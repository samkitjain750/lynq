import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import * as referrals from "../../db/platform/referrals.js";
import * as users from "../../db/users.js";
import * as themes from "../../db/themes.js";
import * as profileSections from "../../db/profile-sections.js";
import { formatUser } from "../../db/formatters.js";
import { requireAuth, type AuthRequest } from "../../middleware/auth.js";
import { requireFeature } from "../../middleware/featureFlag.js";
import { isValidTemplateId, themeDefaultsForTemplate } from "../../lib/page-templates.js";
import { generateTemporaryPassword } from "../../lib/temp-password.js";
import { normalizeEmail } from "../../lib/normalize-email.js";
import { revokeAllRefreshTokensForUser } from "../../lib/jwt.js";
import {
  ensurePartnerForCardScannerOperator,
  syncCardScannerProfilesToPartner,
} from "../../services/card-scanner/card-scanner-partner-link.js";
import * as cardDb from "../../db/card-scanner/index.js";

const router = Router();
router.use(requireFeature("partnerPortal"));

const provisionBusinessSchema = z.object({
  fullName: z.preprocess(
    (val) => (typeof val === "string" ? val.trim() : val),
    z.string().min(2, "Enter the business name").max(80),
  ),
  username: z.preprocess(
    (val) => (typeof val === "string" ? val.trim() : val),
    z.string().regex(/^[a-zA-Z0-9_]{3,30}$/, "Username must be 3–30 letters, numbers, or underscores"),
  ),
  email: z.preprocess(
    (val) => (typeof val === "string" ? normalizeEmail(val) : val),
    z.string().email("Enter a valid email"),
  ),
  template_id: z.string().min(2).max(64).optional(),
});

router.get("/validate/:code", async (req, res) => {
  const partner = await referrals.getPartnerByCode(String(req.params.code).toUpperCase());
  if (!partner) {
    res.status(404).json({ error: "Invalid referral code" });
    return;
  }
  res.json({
    valid: true,
    display_name: partner.display_name,
    referral_code: partner.referral_code,
  });
});

router.post("/register", requireAuth, async (req: AuthRequest, res) => {
  const existing = await referrals.getPartnerByUserId(req.userId!);
  if (existing) {
    res.json({
      id: existing.id,
      referral_code: existing.referral_code,
      display_name: existing.display_name,
      active: Boolean(existing.active),
    });
    return;
  }
  const user = await users.findUserById(req.userId!);
  const partner = await referrals.createPartner(
    req.userId!,
    user?.display_name ?? user?.username ?? null,
  );
  await users.setUserRole(req.userId!, "partner");
  res.status(201).json({
    id: partner.id,
    referral_code: partner.referral_code,
    display_name: partner.display_name,
    active: Boolean(partner.active),
  });
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  let partner = await referrals.getPartnerByUserId(req.userId!);
  if (!partner) {
    const scanCount = await cardDb.countProfilesCreatedByOperator(req.userId!);
    if (scanCount > 0) {
      partner = await ensurePartnerForCardScannerOperator(req.userId!);
      if (partner) await syncCardScannerProfilesToPartner(req.userId!);
    }
  }
  if (!partner) {
    res.status(404).json({ error: "Partner profile not found" });
    return;
  }
  const businessCount = await referrals.countPartnerBusinesses(partner.id);
  res.json({
    id: partner.id,
    referral_code: partner.referral_code,
    display_name: partner.display_name,
    active: Boolean(partner.active),
    business_count: businessCount,
  });
});

router.get("/businesses", requireAuth, async (req: AuthRequest, res) => {
  let partner = await referrals.getPartnerByUserId(req.userId!);
  if (!partner) {
    const scanCount = await cardDb.countProfilesCreatedByOperator(req.userId!);
    if (scanCount > 0) {
      partner = await ensurePartnerForCardScannerOperator(req.userId!);
    }
  }
  if (!partner) {
    res.status(404).json({ error: "Partner profile not found" });
    return;
  }
  await syncCardScannerProfilesToPartner(req.userId!);
  const rows = await referrals.listPartnerBusinesses(partner.id);
  res.json({ businesses: rows });
});

const updateBusinessEmailSchema = z.object({
  email: z.preprocess(
    (val) => (typeof val === "string" ? normalizeEmail(val) : val),
    z.string().email("Enter a valid email"),
  ),
});

/** Partner updates a referred business login email before/without the client signing in. */
router.put("/businesses/:businessUserId/email", requireAuth, async (req: AuthRequest, res) => {
  const partner = await referrals.getPartnerByUserId(req.userId!);
  if (!partner) {
    res.status(404).json({ error: "Partner profile not found" });
    return;
  }
  if (!partner.active) {
    res.status(403).json({ error: "Partner account is inactive" });
    return;
  }

  const businessUserId = String(req.params.businessUserId);
  const canManage = await referrals.partnerCanManageBusiness(req.userId!, businessUserId);
  if (!canManage) {
    res.status(403).json({ error: "You cannot manage this business" });
    return;
  }

  const parsed = updateBusinessEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid email" });
    return;
  }
  const email = parsed.data.email;

  const business = await users.findUserById(businessUserId);
  if (!business) {
    res.status(404).json({ error: "Business not found" });
    return;
  }

  const existing = await users.findUserByEmail(email);
  if (existing && existing.id !== businessUserId) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  const patch: { email: string; contact_email?: string } = { email };
  // Keep contact card in sync when it still matched the old login email.
  if (
    !business.contact_email ||
    business.contact_email.trim().toLowerCase() === business.email.trim().toLowerCase()
  ) {
    patch.contact_email = email;
  }

  const updated = await users.updateUser(businessUserId, patch);
  res.json({
    business_user_id: businessUserId,
    email: updated!.email,
    username: updated!.username,
    display_name: updated!.display_name,
  });
});

/** Partner generates a new one-time password when the client cannot sign in. */
router.post("/businesses/:businessUserId/reset-password", requireAuth, async (req: AuthRequest, res) => {
  const partner = await referrals.getPartnerByUserId(req.userId!);
  if (!partner) {
    res.status(404).json({ error: "Partner profile not found" });
    return;
  }
  if (!partner.active) {
    res.status(403).json({ error: "Partner account is inactive" });
    return;
  }

  const businessUserId = String(req.params.businessUserId);
  const canManage = await referrals.partnerCanManageBusiness(req.userId!, businessUserId);
  if (!canManage) {
    res.status(403).json({ error: "You cannot manage this business" });
    return;
  }

  const business = await users.findUserById(businessUserId);
  if (!business) {
    res.status(404).json({ error: "Business not found" });
    return;
  }

  const temporaryPassword = generateTemporaryPassword();
  const hash = await bcrypt.hash(temporaryPassword, 12);
  await users.updateUser(businessUserId, {
    password: hash,
    must_change_password: true,
  });
  await revokeAllRefreshTokensForUser(businessUserId);

  res.json({
    business_user_id: businessUserId,
    login_email: business.email,
    temporary_password: temporaryPassword,
    username: business.username,
  });
});

router.post("/businesses", requireAuth, async (req: AuthRequest, res) => {
  const partner = await referrals.getPartnerByUserId(req.userId!);
  if (!partner) {
    res.status(404).json({ error: "Partner profile not found" });
    return;
  }
  if (!partner.active) {
    res.status(403).json({ error: "Partner account is inactive" });
    return;
  }

  const parsed = provisionBusinessSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const { fullName, username, email, template_id } = parsed.data;

  const existing = await users.findUserByEmailOrUsername(email, username);
  if (existing) {
    res.status(409).json({ error: "Email or username already in use" });
    return;
  }

  const temporaryPassword = generateTemporaryPassword();
  const hash = await bcrypt.hash(temporaryPassword, 12);
  const user = await users.createUser({
    username,
    email,
    password: hash,
    displayName: fullName,
    contactEmail: email,
    mustChangePassword: true,
    createdByPartnerId: partner.id,
  });

  await referrals.attachBusinessToPartner(partner.id, user.id, partner.referral_code);

  const templateId = template_id && isValidTemplateId(template_id) ? template_id : "blank_profile";
  const themeDefaults = themeDefaultsForTemplate(templateId);
  await themes.upsertTheme(user.id, {
    preset: themeDefaults.preset,
    template_id: themeDefaults.template_id,
    background_color: themeDefaults.background_color,
    background_gradient: themeDefaults.background_gradient,
    button_color: themeDefaults.button_color,
    button_text_color: themeDefaults.button_text_color,
    text_color: themeDefaults.text_color,
    ...(themeDefaults.button_style ? { button_style: themeDefaults.button_style } : {}),
    ...(themeDefaults.button_radius != null ? { button_radius: themeDefaults.button_radius } : {}),
    ...(themeDefaults.show_footer != null ? { show_footer: themeDefaults.show_footer } : {}),
    ...(themeDefaults.show_forms != null ? { show_forms: themeDefaults.show_forms } : {}),
    ...(themeDefaults.show_contact_card != null ? { show_contact_card: themeDefaults.show_contact_card } : {}),
  });
  await profileSections.seedSectionsForTemplate(user.id, templateId);

  const fresh = (await users.findUserById(user.id))!;
  res.status(201).json({
    user: formatUser(fresh),
    login_email: email,
    temporary_password: temporaryPassword,
    profile_url: `${process.env.FRONTEND_URL ?? "http://localhost:5173"}/${username}`,
  });
});

export default router;

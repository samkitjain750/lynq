import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import * as users from "../db/users.js";
import * as links from "../db/links.js";
import * as socials from "../db/socials.js";
import * as themes from "../db/themes.js";
import * as platformQr from "../db/platform/qr.js";
import { formatUser, formatLink, formatSocial, formatTheme } from "../db/formatters.js";
import { userHasCardScannerAccess } from "../lib/card-scanner-access.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";
import { mediaUrlSchema } from "../lib/media.js";
import { contactCardDataSchema, isValidContactUrl } from "../lib/contact-card-data.js";
import { isSafePublicUrl } from "../lib/safe-url.js";
import { revokeAllRefreshTokensForUser } from "../lib/jwt.js";
import {
  canChangeUsername,
  daysUntilUsernameChange,
  usernameChangeAvailableAt,
  usernameChangeBlockedMessage,
} from "../lib/username-change.js";

const usernameField = z.preprocess(
  (val) => (typeof val === "string" ? val.trim() : val),
  z.string().regex(/^[a-zA-Z0-9_]{3,30}$/, "Username must be 3–30 letters, numbers, or underscores"),
);

const passwordField = z.preprocess(
  (val) => (typeof val === "string" ? val.replace(/\r/g, "") : val),
  z.string().min(8, "Password must be at least 8 characters"),
);

const router = Router();
router.use(requireAuth, resolveManageContext);

const nullableStr = (max: number) =>
  z.union([z.string().max(max), z.literal(""), z.null()]).optional();

const nullableEmail = z.union([z.string().email(), z.literal(""), z.null()]).optional();

const nullableUrl = z
  .union([z.string().max(500), z.literal(""), z.null()])
  .optional()
  .refine(
    (v) => v === undefined || v === "" || v === null || isSafePublicUrl(v) || isValidContactUrl(v),
    { message: "Invalid URL" },
  );

const profileUpdateSchema = z.object({
  display_name: z.string().max(80).optional(),
  bio: z.string().max(500).optional().nullable(),
  category: nullableStr(80),
  contact_email: nullableEmail,
  contact_phone: nullableStr(40),
  contact_work_phone: nullableStr(40),
  contact_work_email: nullableEmail,
  contact_company: nullableStr(120),
  contact_website: nullableUrl,
  contact_tagline: nullableStr(160),
  contact_department: nullableStr(80),
  contact_industry: nullableStr(120),
  contact_address_line1: nullableStr(120),
  contact_address_line2: nullableStr(120),
  contact_city: nullableStr(80),
  contact_state: nullableStr(80),
  contact_postal_code: nullableStr(20),
  contact_country: nullableStr(80),
  contact_card_data: contactCardDataSchema.optional().nullable(),
  date_of_birth: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()]).optional(),
  avatar_url: mediaUrlSchema,
  showcase_qr_id: z.union([z.string().min(1).max(36), z.literal(""), z.null()]).optional(),
  showcase_qr_caption: z.union([z.string().max(80), z.literal(""), z.null()]).optional(),
});

function nullIfEmpty(value: string | null | undefined) {
  return value === "" || value === undefined || value === null ? null : value;
}

router.get("/profile", async (req: AuthRequest, res) => {
  const user = await users.findUserById(getTargetUserId(req));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const operator = req.userId ? await users.findUserById(req.userId) : null;
  res.json({
    ...formatUser(user),
    card_scanner_access: operator ? userHasCardScannerAccess(operator) : false,
  });
});

router.put("/profile", requirePasswordChanged, async (req: AuthRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path?.length ? `${issue.path.join(".")}: ` : "";
    res.status(400).json({ error: `${path}${issue?.message ?? "Invalid request"}` });
    return;
  }
  const d = parsed.data;
  const targetUserId = getTargetUserId(req);

  let showcaseQrId: string | null | undefined = undefined;
  if (d.showcase_qr_id !== undefined) {
    if (d.showcase_qr_id === "" || d.showcase_qr_id === null) {
      showcaseQrId = null;
    } else {
      const asset = await platformQr.getQrAsset(d.showcase_qr_id);
      if (!asset || asset.user_id !== targetUserId || !asset.design_json) {
        res.status(400).json({ error: "Choose a designed QR from My QR codes" });
        return;
      }
      showcaseQrId = asset.id;
    }
  }

  const patch: Parameters<typeof users.updateUser>[1] = {};
  if (d.display_name !== undefined) patch.display_name = d.display_name;
  if (d.bio !== undefined) patch.bio = d.bio;
  if (d.category !== undefined) patch.category = d.category;
  if (d.contact_email !== undefined) patch.contact_email = nullIfEmpty(d.contact_email);
  if (d.contact_phone !== undefined) patch.contact_phone = nullIfEmpty(d.contact_phone);
  if (d.contact_work_phone !== undefined) patch.contact_work_phone = nullIfEmpty(d.contact_work_phone);
  if (d.contact_work_email !== undefined) patch.contact_work_email = nullIfEmpty(d.contact_work_email);
  if (d.contact_company !== undefined) patch.contact_company = nullIfEmpty(d.contact_company);
  if (d.contact_website !== undefined) patch.contact_website = nullIfEmpty(d.contact_website);
  if (d.contact_tagline !== undefined) patch.contact_tagline = nullIfEmpty(d.contact_tagline);
  if (d.contact_department !== undefined) patch.contact_department = nullIfEmpty(d.contact_department);
  if (d.contact_industry !== undefined) patch.contact_industry = nullIfEmpty(d.contact_industry);
  if (d.contact_address_line1 !== undefined) patch.contact_address_line1 = nullIfEmpty(d.contact_address_line1);
  if (d.contact_address_line2 !== undefined) patch.contact_address_line2 = nullIfEmpty(d.contact_address_line2);
  if (d.contact_city !== undefined) patch.contact_city = nullIfEmpty(d.contact_city);
  if (d.contact_state !== undefined) patch.contact_state = nullIfEmpty(d.contact_state);
  if (d.contact_postal_code !== undefined) patch.contact_postal_code = nullIfEmpty(d.contact_postal_code);
  if (d.contact_country !== undefined) patch.contact_country = nullIfEmpty(d.contact_country);
  if (d.contact_card_data !== undefined) patch.contact_card_data = d.contact_card_data;
  if (d.date_of_birth !== undefined) {
    patch.date_of_birth =
      d.date_of_birth === "" || d.date_of_birth === null ? null : new Date(d.date_of_birth);
  }
  if (d.avatar_url !== undefined) patch.avatar_url = d.avatar_url;
  if (showcaseQrId !== undefined) patch.showcase_qr_id = showcaseQrId;
  if (d.showcase_qr_caption !== undefined) {
    patch.showcase_qr_caption = nullIfEmpty(d.showcase_qr_caption);
  }

  const user = await users.updateUser(targetUserId, patch);
  res.json(formatUser(user!));
});

router.put("/username", requirePasswordChanged, async (req: AuthRequest, res) => {
  const parsed = usernameField.safeParse(req.body.username);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid username" });
    return;
  }
  const nextUsername = parsed.data;
  const uid = getTargetUserId(req);
  const user = await users.findUserById(uid);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (user.username === nextUsername) {
    res.json(formatUser(user));
    return;
  }
  if (!canChangeUsername(user)) {
    res.status(403).json({
      error: usernameChangeBlockedMessage(user),
      code: "USERNAME_CHANGE_COOLDOWN",
      days_remaining: daysUntilUsernameChange(user),
      username_change_available_at: usernameChangeAvailableAt(user)?.toISOString() ?? null,
    });
    return;
  }
  const taken = await users.findUserByUsername(nextUsername);
  if (taken && taken.id !== uid) {
    res.status(409).json({ error: "Username already taken" });
    return;
  }
  const updated = await users.changeUsername(uid, nextUsername);
  res.json(formatUser(updated!));
});

router.put("/email", requirePasswordChanged, async (req: AuthRequest, res) => {
  if (isManagingBusiness(req)) {
    res.status(403).json({ error: "Cannot change login email while managing a business" });
    return;
  }
  const email = z.string().email().parse(req.body.email);
  const existing = await users.findUserByEmail(email);
  if (existing && existing.id !== req.userId) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }
  const user = await users.updateUser(req.userId!, { email });
  res.json(formatUser(user!));
});

router.put("/password", async (req: AuthRequest, res) => {
  if (isManagingBusiness(req)) {
    res.status(403).json({ error: "Cannot change password while managing a business" });
    return;
  }
  const user = await users.findUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (user.must_change_password) {
    const parsed = z
      .object({
        password: passwordField,
        confirm_password: z.string().min(8),
      })
      .refine((d) => d.password === d.confirm_password, {
        message: "Passwords do not match",
        path: ["confirm_password"],
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
      return;
    }
    const hash = await bcrypt.hash(parsed.data.password, 12);
    await users.updateUser(req.userId!, {
      password: hash,
      must_change_password: false,
      password_changed_at: new Date(),
    });
    res.json({ ok: true });
    return;
  }

  const schema = z.object({
    current_password: z.string().min(1),
    password: passwordField,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }
  if (!(await bcrypt.compare(parsed.data.current_password, user.password))) {
    res.status(401).json({ error: "Current password is incorrect" });
    return;
  }
  const hash = await bcrypt.hash(parsed.data.password, 12);
  await users.updateUser(req.userId!, {
    password: hash,
    password_changed_at: new Date(),
  });
  await revokeAllRefreshTokensForUser(req.userId!);
  res.json({ ok: true });
});

router.delete("/account", requirePasswordChanged, async (req: AuthRequest, res) => {
  if (isManagingBusiness(req)) {
    res.status(403).json({ error: "Cannot delete account while managing a business" });
    return;
  }
  await users.deleteUser(req.userId!);
  res.json({ ok: true });
});

router.get("/export", requirePasswordChanged, async (req: AuthRequest, res) => {
  const uid = getTargetUserId(req);
  const [user, linkRows, socialRows, theme] = await Promise.all([
    users.findUserById(uid),
    links.listLinksByUser(uid),
    socials.listSocialsByUser(uid),
    themes.findThemeByUser(uid),
  ]);
  res.json({
    profile: user ? formatUser(user) : null,
    links: linkRows.map(formatLink),
    socials: socialRows.map(formatSocial),
    theme: theme ? formatTheme(theme) : null,
  });
});

export default router;

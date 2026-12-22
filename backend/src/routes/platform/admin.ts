import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { query, queryOne } from "../../lib/db.js";
import { requireAuth } from "../../middleware/auth.js";
import { requirePasswordChanged } from "../../middleware/requirePasswordChanged.js";
import { requireSuperAdmin } from "../../middleware/roles.js";
import { enabledFeatures } from "../../lib/features.js";
import * as contactSubmissions from "../../db/contact-submissions.js";
import * as referrals from "../../db/platform/referrals.js";
import * as users from "../../db/users.js";
import * as themes from "../../db/themes.js";
import * as profileSections from "../../db/profile-sections.js";
import { formatUser } from "../../db/formatters.js";
import { generateTemporaryPassword } from "../../lib/temp-password.js";
import { themeDefaultsForTemplate } from "../../lib/page-templates.js";

const router = Router();

router.use(requireAuth, requirePasswordChanged, requireSuperAdmin);

router.get("/overview", async (_req, res) => {
  const [userStats, subStats, trafficStats, leadStats, recentUsers, partnerStats] = await Promise.all([
    queryOne<{
      total_users: number;
      total_partners: number;
      total_business_owners: number;
    }>(
      `SELECT
         COUNT(*) AS total_users,
         SUM(CASE WHEN role = 'partner' THEN 1 ELSE 0 END) AS total_partners,
         SUM(CASE WHEN role = 'owner' OR role IS NULL THEN 1 ELSE 0 END) AS total_business_owners
       FROM users`,
    ),
    queryOne<{
      active_subscriptions: number;
      paid_subscriptions: number;
    }>(
      `SELECT
         COUNT(*) AS active_subscriptions,
         SUM(CASE WHEN sp.price_cents > 0 THEN 1 ELSE 0 END) AS paid_subscriptions
       FROM user_subscriptions us
       JOIN subscription_plans sp ON sp.id = us.plan_id
       WHERE us.status = 'active'`,
    ),
    queryOne<{
      profile_views_30d: number;
      link_clicks_30d: number;
    }>(
      `SELECT
         (SELECT COUNT(*) FROM profile_views WHERE created_at >= NOW() - INTERVAL 30 DAY) AS profile_views_30d,
         (SELECT COUNT(*) FROM link_clicks WHERE created_at >= NOW() - INTERVAL 30 DAY) AS link_clicks_30d`,
    ),
    queryOne<{ leads_30d: number }>(
      `SELECT COUNT(*) AS leads_30d FROM crm_leads WHERE created_at >= NOW() - INTERVAL 30 DAY`,
    ),
    query<{
      id: string;
      username: string;
      email: string;
      role: string | null;
      created_at: Date;
    }>(
      `SELECT id, username, email, role, created_at
       FROM users
       ORDER BY created_at DESC
       LIMIT 10`,
    ),
    query<{
      partner_id: string;
      partner_username: string;
      partner_display_name: string | null;
      referred_businesses: number;
      total_commission_cents: number;
      pending_commission_cents: number;
      paid_commission_cents: number;
    }>(
      `SELECT
         cp.id AS partner_id,
         u.username AS partner_username,
         u.display_name AS partner_display_name,
         COUNT(DISTINCT pb.business_user_id) AS referred_businesses,
         COALESCE(SUM(cl.amount_cents), 0) AS total_commission_cents,
         COALESCE(SUM(CASE WHEN cl.status = 'pending' THEN cl.amount_cents ELSE 0 END), 0) AS pending_commission_cents,
         COALESCE(SUM(CASE WHEN cl.status = 'paid' THEN cl.amount_cents ELSE 0 END), 0) AS paid_commission_cents
       FROM campus_partners cp
       JOIN users u ON u.id = cp.user_id
       LEFT JOIN partner_businesses pb ON pb.partner_id = cp.id
       LEFT JOIN commission_ledger cl ON cl.partner_id = cp.id
       GROUP BY cp.id, u.username, u.display_name
       ORDER BY referred_businesses DESC, total_commission_cents DESC
       LIMIT 10`,
    ),
  ]);

  res.json({
    enabled_features: enabledFeatures(),
    stats: {
      total_users: userStats?.total_users ?? 0,
      total_partners: userStats?.total_partners ?? 0,
      total_business_owners: userStats?.total_business_owners ?? 0,
      active_subscriptions: subStats?.active_subscriptions ?? 0,
      paid_subscriptions: subStats?.paid_subscriptions ?? 0,
      profile_views_30d: trafficStats?.profile_views_30d ?? 0,
      link_clicks_30d: trafficStats?.link_clicks_30d ?? 0,
      leads_30d: leadStats?.leads_30d ?? 0,
    },
    recent_users: recentUsers,
    top_partners: partnerStats,
  });
});

router.get("/users", async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "all";
  const page = Math.max(1, Number(req.query.page ?? 1));
  const pageSize = Math.min(100, Math.max(5, Number(req.query.page_size ?? 20)));
  const offset = (page - 1) * pageSize;
  const where: string[] = [];
  const params: Array<string | number> = [];
  if (search) {
    where.push("(username LIKE ? OR email LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status === "active") where.push("suspended = 0");
  if (status === "suspended") where.push("suspended = 1");
  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const totalRow = await queryOne<{ c: number }>(`SELECT COUNT(*) AS c FROM users ${whereSql}`, params);
  const users = await query<{
    id: string;
    username: string;
    email: string;
    role: string | null;
    verified: number;
    created_at: Date;
  }>(
    `SELECT id, username, email, role, verified, created_at
     FROM users ${whereSql}
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset],
  );
  res.json({ users, page, page_size: pageSize, total: totalRow?.c ?? 0 });
});

const userStatusSchema = z.object({ status: z.enum(["active", "suspended"]) });

router.patch("/users/:id/status", async (req, res) => {
  const parsed = userStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const targetId = String(req.params.id);
  const exists = await queryOne<{ id: string; role: string | null }>("SELECT id, role FROM users WHERE id = ?", [targetId]);
  if (!exists) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (exists.role === "super_admin" && parsed.data.status === "suspended") {
    res.status(400).json({ error: "Cannot suspend super admin from this action" });
    return;
  }
  await query("UPDATE users SET suspended = ? WHERE id = ?", [parsed.data.status === "active" ? 0 : 1, targetId]);
  res.json({ ok: true });
});

router.delete("/users/:id", async (req, res) => {
  const targetId = String(req.params.id);
  const current = await queryOne<{ role: string | null }>("SELECT role FROM users WHERE id = ?", [targetId]);
  if (!current) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (current.role === "super_admin") {
    res.status(400).json({ error: "Cannot delete super admin account from this route" });
    return;
  }
  await query("DELETE FROM users WHERE id = ?", [targetId]);
  res.json({ ok: true });
});

router.get("/partners", async (_req, res) => {
  const partners = await query<{
    partner_id: string;
    user_id: string;
    partner_username: string;
    partner_email: string;
    partner_display_name: string | null;
    referral_code: string;
    active: number;
    referred_businesses: number;
    pending_commission_cents: number;
    approved_commission_cents: number;
    paid_commission_cents: number;
  }>(
    `SELECT
       cp.id AS partner_id,
       cp.user_id,
       u.username AS partner_username,
       u.email AS partner_email,
       u.display_name AS partner_display_name,
       cp.referral_code,
       cp.active,
       COUNT(DISTINCT pb.business_user_id) AS referred_businesses,
       COALESCE(SUM(CASE WHEN cl.status = 'pending' THEN cl.amount_cents ELSE 0 END), 0) AS pending_commission_cents,
       COALESCE(SUM(CASE WHEN cl.status = 'approved' THEN cl.amount_cents ELSE 0 END), 0) AS approved_commission_cents,
       COALESCE(SUM(CASE WHEN cl.status = 'paid' THEN cl.amount_cents ELSE 0 END), 0) AS paid_commission_cents
     FROM campus_partners cp
     JOIN users u ON u.id = cp.user_id
     LEFT JOIN partner_businesses pb ON pb.partner_id = cp.id
     LEFT JOIN commission_ledger cl ON cl.partner_id = cp.id
     GROUP BY cp.id, cp.user_id, u.username, u.email, u.display_name, cp.referral_code, cp.active
     ORDER BY cp.created_at DESC`,
  );
  res.json({ partners });
});

const referralCodeField = z.preprocess(
  (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
  z.string().regex(/^[A-Z0-9-]{3,32}$/, "Referral code must be 3–32 letters, numbers, or hyphens"),
);

const adminCreatePartnerSchema = z
  .object({
    user_id: z.string().uuid().optional(),
    fullName: z.preprocess(
      (val) => (typeof val === "string" ? val.trim() : val),
      z.string().min(2).max(80).optional(),
    ),
    username: z.preprocess(
      (val) => (typeof val === "string" ? val.trim() : val),
      z.string().regex(/^[a-zA-Z0-9_]{3,30}$/).optional(),
    ),
    email: z.preprocess(
      (val) => (typeof val === "string" ? val.trim() : val),
      z.string().email().optional(),
    ),
    password: z.preprocess(
      (val) => (typeof val === "string" ? val.replace(/\r/g, "") : val),
      z.string().min(8).optional(),
    ),
    display_name: z.string().max(120).optional(),
    referral_code: referralCodeField.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.user_id) return;
    if (!data.fullName) ctx.addIssue({ code: "custom", message: "Full name is required", path: ["fullName"] });
    if (!data.username) ctx.addIssue({ code: "custom", message: "Username is required", path: ["username"] });
    if (!data.email) ctx.addIssue({ code: "custom", message: "Email is required", path: ["email"] });
  });

async function seedDefaultProfile(userId: string) {
  const themeDefaults = themeDefaultsForTemplate("blank_profile");
  await themes.upsertTheme(userId, {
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
  await profileSections.seedSectionsForTemplate(userId, "blank_profile");
}

router.post("/partners", async (req, res) => {
  const parsed = adminCreatePartnerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const data = parsed.data;
  let temporaryPassword: string | undefined;

  if (data.referral_code && (await referrals.isReferralCodeTaken(data.referral_code))) {
    res.status(409).json({ error: "Referral code already in use" });
    return;
  }

  let userId: string;
  let displayName: string | null;

  if (data.user_id) {
    const user = await users.findUserById(data.user_id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (user.role === "super_admin") {
      res.status(400).json({ error: "Cannot make a super admin a campus partner" });
      return;
    }
    const existingPartner = await referrals.getPartnerByUserId(user.id);
    if (existingPartner) {
      res.status(409).json({ error: "User is already a campus partner" });
      return;
    }
    userId = user.id;
    displayName = data.display_name ?? user.display_name ?? user.username;
  } else {
    const { fullName, username, email } = data;
    const existing = await users.findUserByEmailOrUsername(email!, username!);
    if (existing) {
      res.status(409).json({ error: "Email or username already in use" });
      return;
    }
    const password = data.password ?? generateTemporaryPassword();
    if (!data.password) temporaryPassword = password;
    const hash = await bcrypt.hash(password, 12);
    const user = await users.createUser({
      username: username!,
      email: email!,
      password: hash,
      displayName: fullName!,
      contactEmail: email!,
      mustChangePassword: !data.password,
    });
    await seedDefaultProfile(user.id);
    userId = user.id;
    displayName = data.display_name ?? fullName!;
  }

  const partner = await referrals.createPartner(userId, displayName, data.referral_code ?? null);
  await users.setUserRole(userId, "partner");

  const user = (await users.findUserById(userId))!;
  res.status(201).json({
    partner: {
      id: partner.id,
      user_id: partner.user_id,
      referral_code: partner.referral_code,
      display_name: partner.display_name,
      active: Boolean(partner.active),
    },
    user: formatUser(user),
    login_email: user.email,
    temporary_password: temporaryPassword,
  });
});

const adminUpdatePartnerSchema = z.object({
  active: z.boolean().optional(),
  display_name: z.string().max(120).nullable().optional(),
  referral_code: referralCodeField.optional(),
});

router.patch("/partners/:id", async (req, res) => {
  const parsed = adminUpdatePartnerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const partnerId = String(req.params.id);
  const existing = await referrals.getPartnerById(partnerId);
  if (!existing) {
    res.status(404).json({ error: "Partner not found" });
    return;
  }
  if (parsed.data.referral_code && (await referrals.isReferralCodeTaken(parsed.data.referral_code, partnerId))) {
    res.status(409).json({ error: "Referral code already in use" });
    return;
  }
  const updated = await referrals.updatePartner(partnerId, {
    active: parsed.data.active,
    display_name: parsed.data.display_name,
    referral_code: parsed.data.referral_code,
  });
  res.json({
    partner: {
      id: updated!.id,
      user_id: updated!.user_id,
      referral_code: updated!.referral_code,
      display_name: updated!.display_name,
      active: Boolean(updated!.active),
    },
  });
});

router.get("/subscriptions", async (_req, res) => {
  const plans = await query<{
    slug: string;
    name: string;
    price_cents: number;
    active_users: number;
  }>(
    `SELECT sp.slug, sp.name, sp.price_cents, COUNT(us.id) AS active_users
     FROM subscription_plans sp
     LEFT JOIN user_subscriptions us ON us.plan_id = sp.id AND us.status = 'active'
     WHERE sp.active = 1
     GROUP BY sp.id
     ORDER BY sp.price_cents ASC`,
  );
  res.json({ plans });
});

router.get("/revenue", async (_req, res) => {
  const row = await queryOne<{
    today_cents: number;
    month_cents: number;
    year_cents: number;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN cl.created_at >= CURDATE() THEN cl.amount_cents ELSE 0 END), 0) AS today_cents,
       COALESCE(SUM(CASE WHEN cl.created_at >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN cl.amount_cents ELSE 0 END), 0) AS month_cents,
       COALESCE(SUM(CASE WHEN cl.created_at >= DATE_FORMAT(NOW(), '%Y-01-01') THEN cl.amount_cents ELSE 0 END), 0) AS year_cents
     FROM commission_ledger cl
     WHERE cl.status IN ('approved', 'paid')`,
  );
  res.json({ revenue: row ?? { today_cents: 0, month_cents: 0, year_cents: 0 } });
});

router.get("/analytics", async (_req, res) => {
  const [totals, topCountries, topDevices, topBrowsers] = await Promise.all([
    queryOne<{ total_profile_views: number; total_link_clicks: number }>(
      `SELECT
         (SELECT COUNT(*) FROM profile_views) AS total_profile_views,
         (SELECT COUNT(*) FROM link_clicks) AS total_link_clicks`,
    ),
    query<{ country: string | null; c: number }>(
      "SELECT country, COUNT(*) AS c FROM profile_views GROUP BY country ORDER BY c DESC LIMIT 10",
    ),
    query<{ device: string | null; c: number }>(
      "SELECT device, COUNT(*) AS c FROM profile_views GROUP BY device ORDER BY c DESC LIMIT 10",
    ),
    query<{ browser: string | null; c: number }>(
      "SELECT browser, COUNT(*) AS c FROM profile_views GROUP BY browser ORDER BY c DESC LIMIT 10",
    ),
  ]);
  res.json({
    totals: totals ?? { total_profile_views: 0, total_link_clicks: 0 },
    top_countries: topCountries,
    top_devices: topDevices,
    top_browsers: topBrowsers,
  });
});

router.get("/transactions", async (_req, res) => {
  const page = Math.max(1, Number(_req.query.page ?? 1));
  const pageSize = Math.min(200, Math.max(10, Number(_req.query.page_size ?? 25)));
  const offset = (page - 1) * pageSize;
  const totalRow = await queryOne<{ c: number }>("SELECT COUNT(*) AS c FROM commission_ledger");
  const transactions = await query<{
    id: string;
    business_user_id: string;
    business_username: string | null;
    business_display_name: string | null;
    event_type: string;
    amount_cents: number;
    currency: string;
    status: string;
    created_at: Date;
  }>(
    `SELECT cl.id, cl.business_user_id, u.username AS business_username, u.display_name AS business_display_name,
            cl.event_type, cl.amount_cents, cl.currency, cl.status, cl.created_at
     FROM commission_ledger cl
     LEFT JOIN users u ON u.id = cl.business_user_id
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [pageSize, offset],
  );
  res.json({ transactions, page, page_size: pageSize, total: totalRow?.c ?? 0 });
});

router.get("/crm", async (_req, res) => {
  const [leadSummary, leads] = await Promise.all([
    query<{
      status: string;
      count: number;
    }>("SELECT status, COUNT(*) AS count FROM crm_leads GROUP BY status"),
    query<{
      id: string;
      business_user_id: string;
      name: string;
      email: string | null;
      phone: string | null;
      status: string;
      created_at: Date;
    }>("SELECT id, business_user_id, name, email, phone, status, created_at FROM crm_leads ORDER BY created_at DESC LIMIT 200"),
  ]);
  res.json({ lead_summary: leadSummary, leads });
});

router.get("/support", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const submissions = await contactSubmissions.listSubmissions(status);
  res.json({ submissions });
});

const supportStatusSchema = z.object({ status: z.enum(["new", "contacted", "closed"]) });

router.patch("/support/:id/status", async (req, res) => {
  const parsed = supportStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const ok = await contactSubmissions.updateSubmissionStatus(
    String(req.params.id),
    parsed.data.status,
  );
  if (!ok) {
    res.status(404).json({ error: "Submission not found" });
    return;
  }
  res.json({ ok: true });
});

router.get("/admins", async (_req, res) => {
  const admins = await query<{
    id: string;
    username: string;
    email: string;
    role: string | null;
    created_at: Date;
  }>(
    `SELECT id, username, email, role, created_at
     FROM users
     WHERE role IN ('super_admin', 'admin', 'support_manager', 'finance_manager', 'partner_manager')
     ORDER BY created_at DESC`,
  );
  res.json({ admins });
});

router.get("/system", async (_req, res) => {
  res.json({
    maintenance_mode: process.env.MAINTENANCE_MODE === "true",
    frontend_url: process.env.FRONTEND_URL ?? null,
    upload_dir: process.env.UPLOAD_DIR ?? null,
    enabled_features: enabledFeatures(),
  });
});

router.get("/audit-logs", async (_req, res) => {
  const logs = await query<{
    id: string;
    event_type: string;
    business_user_id: string | null;
    created_at: Date;
  }>("SELECT id, event_type, business_user_id, created_at FROM platform_events ORDER BY created_at DESC LIMIT 200");
  res.json({ logs });
});

export default router;

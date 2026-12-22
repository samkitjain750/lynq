import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import * as users from "../db/users.js";
import * as themes from "../db/themes.js";
import * as referrals from "../db/platform/referrals.js";
import { formatAuthUser } from "../db/formatters.js";
import { createRefreshToken, revokeRefreshToken, signAccessToken, verifyRefreshToken } from "../lib/jwt.js";
import { accessCookieOptions, clearAuthCookieOptions, refreshCookieOptions } from "../lib/auth-cookies.js";
import { isFeatureEnabled } from "../lib/features.js";
import { isValidTemplateId, themeDefaultsForTemplate } from "../lib/page-templates.js";
import * as profileSections from "../db/profile-sections.js";
import { authLimiter } from "../lib/rate-limit.js";

import { revokeAllRefreshTokensForUser } from "../lib/jwt.js";
import { normalizeEmail } from "../lib/normalize-email.js";

const router = Router();

const passwordField = z.preprocess(
  (val) => (typeof val === "string" ? val.replace(/\r/g, "") : val),
  z.string().min(8, "Password must be at least 8 characters"),
);

const registerSchema = z.object({
  fullName: z.preprocess(
    (val) => (typeof val === "string" ? val.trim() : val),
    z.string().min(2, "Enter your full name").max(80),
  ),
  username: z.preprocess(
    (val) => (typeof val === "string" ? val.trim() : val),
    z.string().regex(/^[a-zA-Z0-9_]{3,30}$/, "Username must be 3–30 letters, numbers, or underscores"),
  ),
  email: z.preprocess(
    (val) => (typeof val === "string" ? normalizeEmail(val) : val),
    z.string().email("Enter a valid email"),
  ),
  password: passwordField,
  referral_code: z.string().min(3).max(32).optional(),
  template_id: z.string().min(2).max(64).optional(),
});

const loginSchema = z.object({
  email: z.preprocess(
    (val) => (typeof val === "string" ? normalizeEmail(val) : val),
    z.string().email("Enter a valid email"),
  ),
  password: z.preprocess(
    (val) => (typeof val === "string" ? val.replace(/\r/g, "") : val),
    z.string().min(1, "Enter your password"),
  ),
});

function readRefreshToken(req: import("express").Request) {
  return (req.cookies?.refreshToken as string | undefined) ?? (req.body?.refreshToken as string | undefined);
}

function setAuthCookies(res: import("express").Response, accessToken: string, refreshToken: string) {
  res.cookie("accessToken", accessToken, accessCookieOptions());
  res.cookie("refreshToken", refreshToken, refreshCookieOptions());
}

function clearAuthCookies(res: import("express").Response) {
  res.clearCookie("accessToken", clearAuthCookieOptions());
  res.clearCookie("refreshToken", clearAuthCookieOptions());
}

function isSuspended(user: { suspended?: number }) {
  return Boolean(user.suspended);
}

router.post("/register", authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const { fullName, username, email, password, referral_code, template_id } = parsed.data;

  const existing = await users.findUserByEmailOrUsername(email, username);
  if (existing) {
    res.status(409).json({ error: "Email or username already in use" });
    return;
  }

  const hash = await bcrypt.hash(password, 12);
  const user = await users.createUser({
    username,
    email,
    password: hash,
    displayName: fullName,
    contactEmail: email,
  });

  if (isFeatureEnabled("partnerPortal") && referral_code) {
    const partner = await referrals.getPartnerByCode(referral_code.toUpperCase());
    if (partner) {
      await referrals.attachBusinessToPartner(partner.id, user.id, referral_code.toUpperCase());
    }
  }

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

  const accessToken = signAccessToken(user.id);
  const refreshToken = await createRefreshToken(user.id);
  setAuthCookies(res, accessToken, refreshToken);
  res.status(201).json({ user: formatAuthUser(user), accessToken, refreshToken });
});

router.post("/login", authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid credentials" });
    return;
  }
  const { email, password } = parsed.data;
  const user = await users.findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  if (isSuspended(user)) {
    res.status(403).json({ error: "Account suspended. Contact support." });
    return;
  }

  const accessToken = signAccessToken(user.id);
  const refreshToken = await createRefreshToken(user.id);
  setAuthCookies(res, accessToken, refreshToken);
  res.json({ user: formatAuthUser(user), accessToken, refreshToken });
});

router.post("/refresh", async (req, res) => {
  const token = readRefreshToken(req);
  if (!token) {
    res.status(401).json({ error: "No refresh token" });
    return;
  }
  const row = await verifyRefreshToken(token);
  if (!row) {
    clearAuthCookies(res);
    res.status(401).json({ error: "Invalid refresh token" });
    return;
  }
  const user = await users.findUserById(row.userId);
  if (!user || isSuspended(user)) {
    clearAuthCookies(res);
    res.status(403).json({ error: "Account unavailable" });
    return;
  }
  const accessToken = signAccessToken(row.userId);
  res.cookie("accessToken", accessToken, accessCookieOptions());
  res.json({ ok: true, accessToken, refreshToken: token });
});

router.post("/logout", async (req, res) => {
  const token = readRefreshToken(req);
  if (token) await revokeRefreshToken(token);
  clearAuthCookies(res);
  res.json({ ok: true });
});

export default router;

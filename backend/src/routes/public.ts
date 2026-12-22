import { Router } from "express";
import { z } from "zod";
import * as users from "../db/users.js";
import * as links from "../db/links.js";
import * as socials from "../db/socials.js";
import * as themes from "../db/themes.js";
import * as analytics from "../db/analytics.js";
import * as platformLeads from "../db/platform/leads.js";
import * as platformQr from "../db/platform/qr.js";
import * as contactSubmissions from "../db/contact-submissions.js";
import { formatLink, formatProfileSection, formatPublicTheme } from "../db/formatters.js";
import * as profileSections from "../db/profile-sections.js";
import { getClientIp, parseUserAgent, resolveRequestCountry } from "../lib/analytics.js";
import { isFeatureEnabled } from "../lib/features.js";
import { isLinkPubliclyVisible } from "../lib/link-visibility.js";
import { phoneFromWhatsAppUrl, vcardFromUser } from "../lib/vcard.js";
import { isSafePublicUrl, isSafeRedirectTarget } from "../lib/safe-url.js";
import { publicFormLimiter, trackLimiter } from "../lib/rate-limit.js";
import { isShortGoogleMapsUrl, resolveGoogleMapsUrl } from "../lib/resolve-maps-url.js";
import { ensureCardScannerProfileLayout } from "../services/card-scanner/ProfileGenerationService.js";
import { sanitizeProfileBio } from "../lib/profile-bio.js";

const router = Router();

router.get("/profile/:username", async (req, res) => {
  const user = await users.findUserByUsername(String(req.params.username));
  if (!user) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }
  if (user.role === "super_admin" || user.suspended) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  await ensureCardScannerProfileLayout(user.id);

  const theme = await themes.findThemeByUser(user.id);
  const templateId = theme?.template_id ?? "blank_profile";

  const [linkRows, socialRows, sectionRows] = await Promise.all([
    links.listActiveLinksForProfile(user.id),
    socials.listActiveSocials(user.id),
    profileSections.ensureSections(user.id, templateId),
  ]);

  const contactCardEnabled = theme?.show_contact_card !== 0;

  let showcase_qr: { id: string; design_json: string; caption: string | null } | null = null;
  if (user.showcase_qr_id) {
    const asset = await platformQr.getQrAsset(user.showcase_qr_id);
    if (asset && asset.user_id === user.id && asset.design_json) {
      showcase_qr = {
        id: asset.id,
        design_json: asset.design_json,
        caption: user.showcase_qr_caption?.trim() || null,
      };
    }
  }

  res.json({
    profile: {
      username: user.username,
      display_name: user.display_name,
      bio: sanitizeProfileBio(user.bio, user.display_name),
      avatar_url: user.avatar_url,
      verified: Boolean(user.verified),
      category: user.category,
    },
    links: linkRows.map(formatLink),
    socials: socialRows.map((s) => ({ id: s.id, platform: s.platform, url: s.url, position: s.position, active: Boolean(s.active) })),
    theme: theme ? formatPublicTheme(theme) : null,
    sections: sectionRows
      .filter((s) => s.visible !== 0 && s.section_type !== "subscribe")
      .map(formatProfileSection),
    crm: isFeatureEnabled("crm") ? { enabled: true } : null,
    contact_card: contactCardEnabled ? { enabled: true } : null,
    showcase_qr,
  });
});

router.get("/profile/:username/contact.vcf", async (req, res) => {
  const user = await users.findUserByUsername(String(req.params.username));
  if (!user || user.role === "super_admin" || user.suspended) {
    res.status(404).send("Not found");
    return;
  }

  const [theme, socialRows] = await Promise.all([
    themes.findThemeByUser(user.id),
    socials.listActiveSocials(user.id),
  ]);
  if (theme?.show_contact_card === 0) {
    res.status(404).send("Not found");
    return;
  }

  const frontend = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const profileUrl = `${frontend}/${user.username}`;
  const whatsapp = socialRows.find((s) => s.platform === "whatsapp");
  const phoneFallback = whatsapp ? phoneFromWhatsAppUrl(whatsapp.url) : null;
  const socialUrls = socialRows.map((s) => s.url).filter(Boolean);
  const vcard = vcardFromUser(user, profileUrl, socialUrls, phoneFallback);
  const filename = `${user.username}.vcf`;
  const ua = String(req.get("user-agent") ?? "");
  // iOS Safari: inline opens the native “Add Contact” sheet. attachment often saves to Files only.
  const isIosSafari =
    /iPhone|iPad|iPod/i.test(ua) && /WebKit/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Android/i.test(ua);

  const { device, browser } = parseUserAgent(ua);
  await analytics.recordContactSave(user.id, {
    ip: getClientIp(req),
    country: resolveRequestCountry(req),
    device,
    browser,
  });

  res.setHeader("Content-Type", "text/vcard; charset=utf-8");
  res.setHeader("Content-Disposition", `${isIosSafari ? "inline" : "attachment"}; filename="${filename}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(vcard);
});

router.get("/profile/:username/link/:slug", async (req, res) => {
  const user = await users.findUserByUsername(String(req.params.username));
  if (!user) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (user.role === "super_admin" || user.suspended) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const [link, theme] = await Promise.all([
    links.findLinkByUserAndSlug(user.id, String(req.params.slug)),
    themes.findThemeByUser(user.id),
  ]);
  if (!link) {
    res.status(404).json({ error: "Link not found" });
    return;
  }
  res.json({
    profile: {
      username: user.username,
      display_name: user.display_name,
      avatar_url: user.avatar_url,
    },
    link: formatLink(link),
    theme: theme ? formatPublicTheme(theme) : null,
  });
});

router.get("/spa-routes", async (_req, res) => {
  const [userRows, linkRows] = await Promise.all([
    users.listPublicUsernames(),
    links.listActiveLinksWithUsername(),
  ]);
  const profiles = userRows.map((u) => u.username);
  const linkPaths: { username: string; slug: string }[] = [];
  for (const row of linkRows) {
    if (row.slug && isLinkPubliclyVisible(row)) {
      linkPaths.push({ username: row.username, slug: row.slug });
    }
  }
  res.json({ profiles, linkPaths });
});

router.post("/track/view/:username", trackLimiter, async (req, res) => {
  const user = await users.findUserByUsername(String(req.params.username));
  if (!user) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const ua = req.headers["user-agent"] as string | undefined;
  const { device, browser } = parseUserAgent(ua);
  await analytics.recordProfileView(user.id, {
    ip: getClientIp(req),
    country: resolveRequestCountry(req),
    device,
    browser,
  });
  res.json({ ok: true });
});

router.post("/track/click/:linkId", trackLimiter, async (req, res) => {
  const link = await links.findLinkById(String(req.params.linkId));
  if (!link) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const ua = req.headers["user-agent"] as string | undefined;
  const { device, browser } = parseUserAgent(ua);
  await analytics.recordLinkClick(link.id, link.user_id, {
    ip: getClientIp(req),
    country: resolveRequestCountry(req),
    device,
    browser,
  });
  res.json({ ok: true });
});

const leadSchema = z.object({
  name: z.string().min(1).max(120),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional(),
  message: z.string().max(5000).optional(),
});

router.post("/leads/:username", publicFormLimiter, async (req, res) => {
  if (!isFeatureEnabled("crm")) {
    res.status(404).json({ error: "Feature not enabled" });
    return;
  }
  const user = await users.findUserByUsername(String(req.params.username));
  if (!user) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }
  const parsed = leadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const id = await platformLeads.createLead({
    businessUserId: user.id,
    ...parsed.data,
    source: "public_profile",
  });
  res.status(201).json({ ok: true, id });
});

const contactSchema = z.object({
  fullName: z.string().min(1).max(120),
  email: z.string().email(),
  subject: z.string().max(255).optional(),
  category: z.enum(["support", "billing", "partnership", "legal", "feature", "other"]),
  message: z.string().min(1).max(5000),
});

router.post("/contact", publicFormLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const id = await contactSubmissions.createSubmission(parsed.data);
  res.status(201).json({ ok: true, id });
});

/** Expand short Google Maps links so the profile card can embed a real map. */
router.get("/maps/resolve", trackLimiter, async (req, res) => {
  const raw = String(req.query.url ?? "").trim();
  if (!raw || raw.length > 2048) {
    res.status(400).json({ error: "Invalid url" });
    return;
  }
  if (!isShortGoogleMapsUrl(raw) && !/google\.|maps\.app\.goo\.gl|goo\.gl\/maps|g\.page\//i.test(raw)) {
    res.status(400).json({ error: "Not a Google Maps url" });
    return;
  }
  const resolved = await resolveGoogleMapsUrl(raw);
  if (!resolved) {
    res.status(404).json({ error: "Could not resolve Maps url" });
    return;
  }
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.json({ url: resolved });
});

router.get("/qr/:id", async (req, res) => {
  if (!isFeatureEnabled("qrV2")) {
    res.status(404).json({ error: "Feature not enabled" });
    return;
  }
  const asset = await platformQr.getQrAsset(String(req.params.id));
  if (!asset) {
    res.status(404).json({ error: "QR not found" });
    return;
  }
  await platformQr.incrementQrScan(asset.id);
  const frontend = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const raw = asset.target_path.trim();
  let target: string;
  let ok: boolean;
  if (/^(mailto:|tel:)/i.test(raw)) {
    target = raw;
    ok = isSafePublicUrl(raw);
  } else if (/^https?:\/\//i.test(raw)) {
    target = raw;
    ok = isSafeRedirectTarget(raw, frontend);
  } else {
    target = `${frontend}${raw.startsWith("/") ? "" : "/"}${raw}`;
    ok = isSafeRedirectTarget(target, frontend);
  }
  if (!ok) {
    res.status(400).json({ error: "Invalid redirect target" });
    return;
  }
  res.redirect(302, target);
});

export default router;

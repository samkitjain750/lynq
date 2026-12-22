import { Router } from "express";
import { z } from "zod";
import * as themes from "../db/themes.js";
import * as savedThemes from "../db/savedThemes.js";
import { formatSavedTheme, formatTheme } from "../db/formatters.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);

const backgroundPositionSchema = z
  .string()
  .regex(/^\d{1,3}%\s+\d{1,3}%$/, "Invalid background position")
  .nullable()
  .optional();

const brandLogoSchema = z
  .enum(["full_color", "full_white", "icon_color", "icon_white"])
  .nullable()
  .optional();

const themeFieldsSchema = z.object({
  background_color: z.string(),
  background_gradient: z.string().nullable().optional(),
  background_image: z.string().nullable().optional(),
  background_position: backgroundPositionSchema,
  button_style: z.string(),
  button_radius: z.number().int().min(0).max(32),
  button_shadow: z.string(),
  button_color: z.string(),
  button_text_color: z.string(),
  font_family: z.string(),
  text_color: z.string(),
  avatar_shape: z.string(),
  brand_logo: brandLogoSchema,
});

const themeUpdateSchema = z.object({
  preset: z.string().optional(),
  template_id: z.string().optional(),
  background_color: z.string().optional(),
  background_gradient: z.string().nullable().optional(),
  background_image: z.string().nullable().optional(),
  background_position: backgroundPositionSchema,
  button_style: z.string().optional(),
  button_radius: z.number().int().min(0).max(32).optional(),
  button_shadow: z.string().optional(),
  button_color: z.string().optional(),
  button_text_color: z.string().optional(),
  font_family: z.string().optional(),
  text_color: z.string().optional(),
  avatar_shape: z.string().optional(),
  brand_logo: brandLogoSchema,
  show_footer: z.boolean().optional(),
  show_forms: z.boolean().optional(),
  show_contact_card: z.boolean().optional(),
});

const saveThemeSchema = themeFieldsSchema.extend({
  name: z.string().min(1).max(80),
});

router.get("/", async (req: AuthRequest, res) => {
  const theme = await themes.ensureTheme(getTargetUserId(req));
  res.json(formatTheme(theme));
});

router.put("/", async (req: AuthRequest, res) => {
  const parsed = themeUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  const theme = await themes.upsertTheme(getTargetUserId(req), {
    ...parsed.data,
    ...(parsed.data.show_footer !== undefined
      ? { show_footer: parsed.data.show_footer ? 1 : 0 }
      : {}),
    ...(parsed.data.show_forms !== undefined
      ? { show_forms: parsed.data.show_forms ? 1 : 0 }
      : {}),
    ...(parsed.data.show_contact_card !== undefined
      ? { show_contact_card: parsed.data.show_contact_card ? 1 : 0 }
      : {}),
  });
  res.json(formatTheme(theme));
});

router.get("/saved", async (req: AuthRequest, res) => {
  const rows = await savedThemes.listSavedThemes(getTargetUserId(req));
  res.json(rows.map(formatSavedTheme));
});

router.post("/saved", async (req: AuthRequest, res) => {
  const parsed = saveThemeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  const count = await savedThemes.countSavedThemes(getTargetUserId(req));
  if (count >= 12) {
    res.status(400).json({ error: "Maximum 12 saved themes. Delete one to add another." });
    return;
  }
  const { name, ...fields } = parsed.data;
  const row = await savedThemes.createSavedTheme(getTargetUserId(req), {
    name,
    background_color: fields.background_color,
    background_gradient: fields.background_gradient ?? null,
    background_image: fields.background_image ?? null,
    background_position: fields.background_position ?? "50% 50%",
    button_style: fields.button_style,
    button_radius: fields.button_radius,
    button_shadow: fields.button_shadow,
    button_color: fields.button_color,
    button_text_color: fields.button_text_color,
    font_family: fields.font_family,
    text_color: fields.text_color,
    avatar_shape: fields.avatar_shape,
    brand_logo: fields.brand_logo ?? null,
  });
  res.status(201).json(formatSavedTheme(row));
});

router.post("/saved/:id/apply", async (req: AuthRequest, res) => {
  const saved = await savedThemes.findSavedTheme(getTargetUserId(req), String(req.params.id));
  if (!saved) {
    res.status(404).json({ error: "Saved theme not found" });
    return;
  }
  const theme = await themes.upsertTheme(getTargetUserId(req), {
    preset: `custom-${saved.id}`,
    background_color: saved.background_color,
    background_gradient: saved.background_gradient,
    background_image: saved.background_image,
    background_position: saved.background_position ?? "50% 50%",
    button_style: saved.button_style,
    button_radius: saved.button_radius,
    button_shadow: saved.button_shadow,
    button_color: saved.button_color,
    button_text_color: saved.button_text_color,
    font_family: saved.font_family,
    text_color: saved.text_color,
    avatar_shape: saved.avatar_shape,
    brand_logo: saved.brand_logo ?? null,
  });
  res.json(formatTheme(theme));
});

router.delete("/saved/:id", async (req: AuthRequest, res) => {
  const ok = await savedThemes.deleteSavedTheme(getTargetUserId(req), String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: "Saved theme not found" });
    return;
  }
  res.json({ ok: true });
});

export default router;

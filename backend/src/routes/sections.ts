import { Router } from "express";
import { z } from "zod";
import * as profileSections from "../db/profile-sections.js";
import * as themes from "../db/themes.js";
import { formatProfileSection, formatTheme } from "../db/formatters.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";
import { isValidTemplateId, themeDefaultsForTemplate } from "../lib/page-templates.js";
import { labelForSectionType, sectionKeysForTemplate } from "../lib/section-types.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);

const sectionItemSchema = z.object({
  section_type: z.string().min(1).max(64),
  position: z.number().int().min(0),
  visible: z.boolean(),
  title: z.string().max(120).nullable().optional(),
  config: z.record(z.unknown()).nullable().optional(),
});

const updateSectionsSchema = z.object({
  sections: z.array(sectionItemSchema).min(1),
});

const applyTemplateSchema = z.object({
  template_id: z.string().min(2).max(64),
});

router.get("/", async (req: AuthRequest, res) => {
  const theme = await themes.ensureTheme(getTargetUserId(req));
  const templateId = theme.template_id ?? "blank_profile";
  const rows = await profileSections.ensureSections(getTargetUserId(req), templateId);
  res.json(rows.filter((s) => s.section_type !== "subscribe").map(formatProfileSection));
});

router.put("/", async (req: AuthRequest, res) => {
  const parsed = updateSectionsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid sections" });
    return;
  }
  const rows = await profileSections.replaceSections(getTargetUserId(req), parsed.data.sections);
  res.json(rows.map(formatProfileSection));
});

router.post("/apply-template", async (req: AuthRequest, res) => {
  const parsed = applyTemplateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid template" });
    return;
  }
  const { template_id } = parsed.data;
  if (!isValidTemplateId(template_id)) {
    res.status(400).json({ error: "Unknown template" });
    return;
  }

  const defaults = themeDefaultsForTemplate(template_id);
  const theme = await themes.upsertTheme(getTargetUserId(req), {
    preset: defaults.preset,
    template_id: defaults.template_id,
    background_color: defaults.background_color,
    background_gradient: defaults.background_gradient,
    button_color: defaults.button_color,
    button_text_color: defaults.button_text_color,
    text_color: defaults.text_color,
    ...(defaults.button_style ? { button_style: defaults.button_style } : {}),
    ...(defaults.button_radius != null ? { button_radius: defaults.button_radius } : {}),
    ...(defaults.show_footer != null ? { show_footer: defaults.show_footer } : {}),
    ...(defaults.show_forms != null ? { show_forms: defaults.show_forms } : {}),
    ...(defaults.show_contact_card != null ? { show_contact_card: defaults.show_contact_card } : {}),
  });

  await profileSections.seedSectionsForTemplate(getTargetUserId(req), template_id);
  const sections = await profileSections.listSectionsByUser(getTargetUserId(req));

  res.json({
    theme: formatTheme(theme),
    sections: sections.map(formatProfileSection),
    template_id,
    section_types: sectionKeysForTemplate(template_id).map((k) => ({
      type: k,
      label: labelForSectionType(k),
    })),
  });
});

export default router;

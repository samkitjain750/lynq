import { Router } from "express";
import { z } from "zod";
import * as socials from "../db/socials.js";
import { formatSocial } from "../db/formatters.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";
import { isSafePublicUrl } from "../lib/safe-url.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);

const PLATFORMS = ["instagram", "facebook", "x", "linkedin", "youtube", "pinterest", "whatsapp", "whatsapp_channel", "telegram", "phone", "maps"];

const socialUrlSchema = z.string().refine(isSafePublicUrl, { message: "Invalid URL — use http(s), mailto, or tel links only" });

router.get("/", async (req: AuthRequest, res) => {
  const rows = await socials.listSocialsByUser(getTargetUserId(req));
  res.json(rows.map(formatSocial));
});

router.post("/", async (req: AuthRequest, res) => {
  const schema = z.object({ platform: z.enum(PLATFORMS as [string, ...string[]]), url: socialUrlSchema });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  const count = await socials.countSocialsByUser(getTargetUserId(req));
  const row = await socials.createSocial(getTargetUserId(req), parsed.data.platform, parsed.data.url, count);
  res.status(201).json(formatSocial(row));
});

router.put("/:id", async (req: AuthRequest, res) => {
  const schema = z.object({ url: socialUrlSchema.optional(), active: z.boolean().optional(), position: z.number().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  const id = String(req.params.id);
  const existing = await socials.findSocialByUserAndId(getTargetUserId(req), id);
  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const row = await socials.updateSocial(existing.id, parsed.data);
  res.json(formatSocial(row!));
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const existing = await socials.findSocialByUserAndId(getTargetUserId(req), id);
  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  await socials.deleteSocial(existing.id);
  res.json({ ok: true });
});

router.post("/reorder", async (req: AuthRequest, res) => {
  const ids = z.array(z.string()).parse(req.body.ids);
  await socials.reorderSocials(getTargetUserId(req), ids);
  res.json({ ok: true });
});

export default router;

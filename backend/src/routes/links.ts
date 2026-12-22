import { Router } from "express";
import { z } from "zod";
import * as links from "../db/links.js";
import { formatLink } from "../db/formatters.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";
import { mediaUrlSchema } from "../lib/media.js";
import { isSafePublicUrl, normalizeLinkUrl } from "../lib/safe-url.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "").slice(0, 60) || "link";
}

const linkUrlSchema = z.string().transform(normalizeLinkUrl).refine(isSafePublicUrl, { message: "Invalid URL — use http(s), mailto, or tel links only" });

const linkSchema = z.object({
  title: z.string().min(1).max(200),
  url: linkUrlSchema,
  thumbnail: mediaUrlSchema,
  thumbnail_fit: z.enum(["cover", "contain"]).optional(),
  maps_display: z.enum(["embed", "button"]).optional(),
  slug: z.string().max(60).nullable().optional(),
  description: z.string().max(500).nullable().optional(),
  active: z.boolean().optional(),
  featured: z.boolean().optional(),
  scheduled_at: z.string().datetime().nullable().optional(),
  scheduled_end_at: z.string().datetime().nullable().optional(),
  schedule_weekdays: z.array(z.number().int().min(0).max(6)).nullable().optional(),
  schedule_daily_start: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional(),
  schedule_daily_end: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional(),
});

router.get("/", async (req: AuthRequest, res) => {
  const rows = await links.listLinksByUser(getTargetUserId(req));
  res.json(rows.map(formatLink));
});

router.post("/", async (req: AuthRequest, res) => {
  const parsed = linkSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  try {
    const count = await links.countLinksByUser(getTargetUserId(req));
    const slug = parsed.data.slug ?? slugify(parsed.data.title);
    const link = await links.createLink({
      userId: getTargetUserId(req),
      title: parsed.data.title,
      url: parsed.data.url,
      thumbnail: parsed.data.thumbnail ?? null,
      thumbnailFit: parsed.data.thumbnail_fit,
      mapsDisplay: parsed.data.maps_display,
      slug,
      description: parsed.data.description ?? null,
      active: parsed.data.active ?? true,
      featured: parsed.data.featured ?? false,
      position: count,
      scheduledAt: parsed.data.scheduled_at ? new Date(parsed.data.scheduled_at) : null,
      scheduledEndAt: parsed.data.scheduled_end_at ? new Date(parsed.data.scheduled_end_at) : null,
    });
    res.status(201).json(formatLink(link));
  } catch (err) {
    const msg = (err as { code?: string }).code === "ER_DUP_ENTRY" ? "That URL slug is already used" : "Failed to create link";
    res.status(400).json({ error: msg });
  }
});

router.put("/:id", async (req: AuthRequest, res) => {
  const parsed = linkSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  const id = String(req.params.id);
  const existing = await links.findLinkByUserAndId(getTargetUserId(req), id);
  if (!existing) {
    res.status(404).json({ error: "Link not found" });
    return;
  }
  const d = parsed.data;
  const timeField = (v: string | null | undefined) => {
    if (v === undefined) return undefined;
    if (v === null) return null;
    return v.length === 5 ? `${v}:00` : v;
  };
  try {
    const link = await links.updateLink(existing.id, {
      title: d.title,
      url: d.url,
      thumbnail: d.thumbnail,
      thumbnail_fit: d.thumbnail_fit,
      maps_display: d.maps_display,
      slug: d.slug,
      description: d.description,
      active: d.active,
      featured: d.featured,
      scheduled_at: d.scheduled_at === undefined ? undefined : d.scheduled_at ? new Date(d.scheduled_at) : null,
      scheduled_end_at: d.scheduled_end_at === undefined ? undefined : d.scheduled_end_at ? new Date(d.scheduled_end_at) : null,
      schedule_weekdays: d.schedule_weekdays,
      schedule_daily_start: timeField(d.schedule_daily_start),
      schedule_daily_end: timeField(d.schedule_daily_end),
    });
    res.json(formatLink(link!));
  } catch (err) {
    const msg = (err as { code?: string }).code === "ER_DUP_ENTRY" ? "That URL slug is already used" : "Failed to update link";
    res.status(400).json({ error: msg });
  }
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const existing = await links.findLinkByUserAndId(getTargetUserId(req), id);
  if (!existing) {
    res.status(404).json({ error: "Link not found" });
    return;
  }
  await links.deleteLink(existing.id);
  res.json({ ok: true });
});

router.post("/reorder", async (req: AuthRequest, res) => {
  const ids = z.array(z.string()).parse(req.body.ids);
  await links.reorderLinks(getTargetUserId(req), ids);
  res.json({ ok: true });
});

export default router;

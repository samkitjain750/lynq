import { Router } from "express";
import { z } from "zod";
import * as subscribe from "../db/subscribe.js";
import { formatSubscriber, formatSubscribeSettings } from "../db/formatters.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);

const settingsSchema = z.object({
  enabled: z.boolean().optional(),
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(500).nullable().optional(),
  button_text: z.string().min(1).max(60).optional(),
});

router.get("/settings", async (req: AuthRequest, res) => {
  const settings = await subscribe.ensureSettings(getTargetUserId(req));
  const count = await subscribe.countSubscribers(getTargetUserId(req));
  res.json({ ...formatSubscribeSettings(settings), subscriber_count: count });
});

router.put("/settings", async (req: AuthRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  const settings = await subscribe.updateSettings(getTargetUserId(req), parsed.data);
  const count = await subscribe.countSubscribers(getTargetUserId(req));
  res.json({ ...formatSubscribeSettings(settings), subscriber_count: count });
});

router.get("/", async (req: AuthRequest, res) => {
  const rows = await subscribe.listSubscribers(getTargetUserId(req));
  res.json(rows.map(formatSubscriber));
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const ok = await subscribe.deleteSubscriber(getTargetUserId(req), String(req.params.id));
  if (!ok) {
    res.status(404).json({ error: "Subscriber not found" });
    return;
  }
  res.json({ ok: true });
});

router.get("/export", async (req: AuthRequest, res) => {
  const rows = await subscribe.listSubscribers(getTargetUserId(req));
  const lines = ["email,subscribed_at", ...rows.map((r) => `${r.email},${new Date(r.created_at).toISOString()}`)];
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", 'attachment; filename="subscribers.csv"');
  res.send(lines.join("\n"));
});

export default router;

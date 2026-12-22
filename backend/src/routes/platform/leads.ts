import { Router } from "express";
import { z } from "zod";
import * as leads from "../../db/platform/leads.js";
import { requireAuth, type AuthRequest } from "../../middleware/auth.js";
import { requirePasswordChanged } from "../../middleware/requirePasswordChanged.js";
import { requireFeature } from "../../middleware/featureFlag.js";

import { resolveManageContext } from "../../middleware/partnerManage.js";
import { getTargetUserId } from "../../lib/target-user.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);
router.use(requireFeature("crm"));

router.get("/", async (req: AuthRequest, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const rows = await leads.listLeads(getTargetUserId(req), status);
  res.json({ leads: rows });
});

const createSchema = z.object({
  name: z.string().min(1).max(120),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional(),
  message: z.string().max(5000).optional(),
  source: z.string().max(40).optional(),
});

router.post("/", async (req: AuthRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const id = await leads.createLead({
    businessUserId: getTargetUserId(req),
    ...parsed.data,
  });
  res.status(201).json({ id });
});

const statusSchema = z.object({ status: z.enum(["new", "contacted", "qualified", "won", "lost"]) });

router.patch("/:id/status", async (req: AuthRequest, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const leadId = String(req.params.id);
  const ok = await leads.updateLeadStatus(leadId, getTargetUserId(req), parsed.data.status);
  if (!ok) {
    res.status(404).json({ error: "Lead not found" });
    return;
  }
  res.json({ ok: true });
});

export default router;

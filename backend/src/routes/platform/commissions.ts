import { Router } from "express";
import { z } from "zod";
import * as commissions from "../../db/platform/commissions.js";
import * as referrals from "../../db/platform/referrals.js";
import { requireAuth, type AuthRequest } from "../../middleware/auth.js";
import { requirePasswordChanged } from "../../middleware/requirePasswordChanged.js";
import { requireFeature } from "../../middleware/featureFlag.js";
import { requireSuperAdmin } from "../../middleware/roles.js";

const router = Router();
router.use(requireAuth, requirePasswordChanged);
router.use(requireFeature("commissionLedger"));

router.get("/", async (req: AuthRequest, res) => {
  const partner = await referrals.getPartnerByUserId(req.userId!);
  if (!partner) {
    res.status(404).json({ error: "Partner profile not found" });
    return;
  }
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const [rows, summary] = await Promise.all([
    commissions.listCommissionsForPartner(partner.id, status),
    commissions.getCommissionSummary(partner.id),
  ]);
  res.json({ commissions: rows, summary });
});

router.get("/summary", async (req: AuthRequest, res) => {
  const partner = await referrals.getPartnerByUserId(req.userId!);
  if (!partner) {
    res.status(404).json({ error: "Partner profile not found" });
    return;
  }
  const summary = await commissions.getCommissionSummary(partner.id);
  res.json({ summary });
});

router.get("/admin", requireSuperAdmin, async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const rows = await commissions.listAllCommissions(status);
  res.json({ commissions: rows });
});

const statusSchema = z.object({ status: z.enum(["pending", "approved", "paid", "rejected"]) });

router.patch("/admin/:id/status", requireSuperAdmin, async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const ok = await commissions.updateCommissionStatus(String(req.params.id), parsed.data.status);
  if (!ok) {
    res.status(404).json({ error: "Commission not found" });
    return;
  }
  res.json({ ok: true });
});

export default router;

import { Router } from "express";
import { z } from "zod";
import * as billing from "../../db/platform/billing.js";
import * as referrals from "../../db/platform/referrals.js";
import * as commissions from "../../db/platform/commissions.js";
import { requireAuth, type AuthRequest } from "../../middleware/auth.js";
import { requirePasswordChanged } from "../../middleware/requirePasswordChanged.js";
import { requireFeature } from "../../middleware/featureFlag.js";
import { isFeatureEnabled } from "../../lib/features.js";

const router = Router();
router.use(requireFeature("billing"));

router.get("/plans", async (_req, res) => {
  const plans = await billing.listActivePlans();
  res.json({ plans });
});

router.get("/subscription", requireAuth, requirePasswordChanged, async (req: AuthRequest, res) => {
  const sub = await billing.getUserSubscription(req.userId!);
  res.json({ subscription: sub });
});

const subscribeSchema = z.object({ plan_slug: z.string().min(1).max(40) });
const PAID_PLAN_COMMISSION_CENTS: Record<string, number> = {
  pro: 15000,
  business: 30000,
};

router.post("/subscribe", requireAuth, requirePasswordChanged, async (req: AuthRequest, res) => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const plan = await billing.getPlanBySlug(parsed.data.plan_slug);
  if (!plan) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }
  if (plan.price_cents > 0) {
    res.status(403).json({ error: "Paid plans require payment integration. Contact support to upgrade." });
    return;
  }
  const id = await billing.assignSubscription(req.userId!, plan.id);
  const sub = await billing.getUserSubscription(req.userId!);

  let commission_created = false;
  if (
    isFeatureEnabled("partnerPortal") &&
    isFeatureEnabled("commissionLedger") &&
    plan.price_cents > 0
  ) {
    const partner = await referrals.getPartnerForBusinessUser(req.userId!);
    if (partner) {
      const alreadyCredited = await commissions.hasPaidPlanCommission(req.userId!);
      if (!alreadyCredited) {
        const amountCents = PAID_PLAN_COMMISSION_CENTS[plan.slug] ?? Math.round(plan.price_cents * 0.2);
        await commissions.createCommissionEntry({
          partnerId: partner.id,
          businessUserId: req.userId!,
          eventType: "paid_plan_activation",
          amountCents,
          notes: `Paid plan activated: ${plan.name}`,
          referenceId: `subscription:${id}`,
        });
        commission_created = true;
      }
    }
  }

  res.status(201).json({ id, subscription: sub, commission_created });
});

export default router;

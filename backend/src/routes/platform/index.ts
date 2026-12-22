import { Router } from "express";
import { enabledFeatures } from "../../lib/features.js";
import referralsRoutes from "./referrals.js";
import commissionsRoutes from "./commissions.js";
import leadsRoutes from "./leads.js";
import qrRoutes from "./qr.js";
import billingRoutes from "./billing.js";
import adminRoutes from "./admin.js";
import cardScannerRoutes from "./card-scanner.js";

const router = Router();

router.get("/status", (_req, res) => {
  res.json({
    platform: "lynq",
    enabled_features: enabledFeatures(),
  });
});

router.use("/referrals", referralsRoutes);
router.use("/commissions", commissionsRoutes);
router.use("/leads", leadsRoutes);
router.use("/qr", qrRoutes);
router.use("/billing", billingRoutes);
router.use("/admin", adminRoutes);
router.use("/card-scanner", cardScannerRoutes);

export default router;

import { Router } from "express";
import { z } from "zod";
import * as qr from "../../db/platform/qr.js";
import * as users from "../../db/users.js";
import { requireAuth, type AuthRequest } from "../../middleware/auth.js";
import { requirePasswordChanged } from "../../middleware/requirePasswordChanged.js";
import { requireFeature } from "../../middleware/featureFlag.js";

import { resolveManageContext } from "../../middleware/partnerManage.js";
import { getTargetUserId } from "../../lib/target-user.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);
router.use(requireFeature("qrV2"));

router.get("/", async (req: AuthRequest, res) => {
  const qrType = typeof req.query.type === "string" ? req.query.type : undefined;
  const rows = await qr.listQrAssets(getTargetUserId(req), qrType);
  res.json({ qr_codes: rows });
});

const createSchema = z.object({
  qr_type: z.enum(["business", "review", "whatsapp", "custom"]).default("business"),
  label: z.string().max(120).optional(),
  target_path: z.string().min(1).max(500),
  /** Designer snapshot (styles, colors, logo). Stored as JSON string. */
  design_json: z.union([z.string().max(2_500_000), z.record(z.string(), z.unknown())]).optional(),
});

router.post("/", async (req: AuthRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const rawDesign = parsed.data.design_json;
  const designJson =
    rawDesign == null
      ? null
      : typeof rawDesign === "string"
        ? rawDesign
        : JSON.stringify(rawDesign);
  const id = await qr.createQrAsset({
    userId: getTargetUserId(req),
    qrType: parsed.data.qr_type,
    label: parsed.data.label,
    targetPath: parsed.data.target_path,
    designJson,
  });
  res.status(201).json({ id });
});

router.post("/:id/scan", async (req, res) => {
  const qrId = String(req.params.id);
  const asset = await qr.getQrAsset(qrId);
  if (!asset) {
    res.status(404).json({ error: "QR not found" });
    return;
  }
  await qr.incrementQrScan(qrId);
  res.json({ target_path: asset.target_path, qr_type: asset.qr_type });
});

const updateSchema = z.object({
  label: z.string().max(120).nullable().optional(),
  target_path: z.string().min(1).max(500).optional(),
  qr_type: z.enum(["business", "review", "whatsapp", "custom"]).optional(),
});

router.put("/:id", async (req: AuthRequest, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const userId = getTargetUserId(req);
  const updated = await qr.updateQrAsset(String(req.params.id), userId, parsed.data);
  if (!updated) {
    res.status(404).json({ error: "QR not found" });
    return;
  }
  res.json({ qr_code: updated });
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const userId = getTargetUserId(req);
  const qrId = String(req.params.id);
  const ok = await qr.deleteQrAsset(qrId, userId);
  if (!ok) {
    res.status(404).json({ error: "QR not found" });
    return;
  }
  const owner = await users.findUserById(userId);
  if (owner?.showcase_qr_id === qrId) {
    await users.updateUser(userId, { showcase_qr_id: null });
  }
  res.json({ ok: true });
});

export default router;

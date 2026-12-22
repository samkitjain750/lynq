import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { requireAuth, type AuthRequest } from "../../middleware/auth.js";
import { requirePasswordChanged } from "../../middleware/requirePasswordChanged.js";
import { requireFeature } from "../../middleware/featureFlag.js";
import { requireCardScannerAccess } from "../../middleware/cardScannerAccess.js";
import * as cardDb from "../../db/card-scanner/index.js";
import { runProcessingPipeline, retryStage } from "../../services/card-scanner/CardPipelineService.js";
import { createProfileFromCard, regenerateCredentials, repairCardScannerProfile, ensurePartnerLinkForScannedCard } from "../../services/card-scanner/ProfileGenerationService.js";
import {
  buildActivationUrl,
  buildWhatsAppMessage,
  sendWhatsAppMessage,
} from "../../services/card-scanner/WhatsAppService.js";
import type { ExtractedContactData } from "../../services/card-scanner/types.js";
import { normalizeExtractedPayload } from "../../services/card-scanner/normalize-extracted.js";
import { slugifyUsername } from "../../services/card-scanner/slug.js";
import * as users from "../../db/users.js";

const router = Router();
router.use(requireAuth, requirePasswordChanged, requireFeature("cardScanner"), requireCardScannerAccess());

const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const cardUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
      cb(null, `card-${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only images allowed"));
      return;
    }
    cb(null, true);
  },
});

const extractedSchema = z.object({
  first_name: z.string().nullable().optional(),
  middle_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  full_name: z.string().nullable().optional(),
  designation: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  company_name: z.string().nullable().optional(),
  company_description: z.string().nullable().optional(),
  industry: z.string().nullable().optional(),
  mobile: z.string().nullable().optional(),
  office_phone: z.string().nullable().optional(),
  whatsapp: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  secondary_email: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  instagram: z.string().nullable().optional(),
  facebook: z.string().nullable().optional(),
  linkedin: z.string().nullable().optional(),
  twitter: z.string().nullable().optional(),
  youtube: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  postal_code: z.string().nullable().optional(),
  tagline: z.string().nullable().optional(),
  services: z.array(z.string()).nullable().optional(),
  additional_text: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  additional_contacts: z
    .array(
      z.object({
        full_name: z.string().nullable().optional(),
        designation: z.string().nullable().optional(),
        mobile: z.string().nullable().optional(),
        office_phone: z.string().nullable().optional(),
        whatsapp: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
});

const emptyToNull = (value: unknown) => (value === "" ? null : value);

const profileUsernameSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
  z
    .string({ required_error: "Username is required" })
    .min(3, "Username must be at least 3 characters")
    .max(40, "Username must be at most 40 characters")
    .regex(/^[a-z0-9-]+$/, "Username may only use lowercase letters, numbers, and hyphens"),
);

const createProfileSchema = z.object({
  use_existing_user_id: z.preprocess(emptyToNull, z.string().uuid().nullable().optional()),
  email_override: z.preprocess(
    emptyToNull,
    z.string({ required_error: "Email is required" }).email("Valid email is required"),
  ),
  username_override: z.preprocess(emptyToNull, profileUsernameSchema),
});

async function loadFullCard(id: string) {
  const card = await cardDb.findScannedCardById(id);
  if (!card) return null;
  const contact = await cardDb.findExtractedContact(id);
  const images = await cardDb.listCardImages(id);
  const logos = await cardDb.listLogos(id);
  const logs = await cardDb.listProcessingLogs(id);
  const whatsappLogs = await cardDb.listWhatsAppLogs(id);
  return {
    ...cardDb.formatCardRecord(card, contact, images, logos),
    processing_logs: logs,
    whatsapp_logs: whatsappLogs,
  };
}

router.get("/stats", async (req: AuthRequest, res) => {
  const stats = await cardDb.getDashboardStats(req.userId!);
  const recent = await cardDb.listScannedCards({ operatorUserId: req.userId!, limit: 8 });
  const recentWithMeta = await Promise.all(
    recent.map(async (c) => {
      const contact = await cardDb.findExtractedContact(c.id);
      return {
        id: c.id,
        status: c.status,
        person_name: contact?.data_json?.full_name ?? null,
        company_name: contact?.data_json?.company_name ?? null,
        profile_url: c.profile_url,
        whatsapp_status: c.whatsapp_status,
        created_at: c.created_at,
      };
    }),
  );
  res.json({ stats, recent: recentWithMeta });
});

router.get("/cards", async (req: AuthRequest, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const whatsappStatus = typeof req.query.whatsapp_status === "string" ? req.query.whatsapp_status : undefined;
  const fromDate = typeof req.query.from === "string" ? req.query.from : undefined;
  const toDate = typeof req.query.to === "string" ? req.query.to : undefined;
  const cards = await cardDb.listScannedCards({
    operatorUserId: req.userId!,
    q,
    status,
    whatsappStatus,
    fromDate,
    toDate,
    limit: 50,
  });
  const rows = await Promise.all(
    cards.map(async (c) => {
      const contact = await cardDb.findExtractedContact(c.id);
      return {
        id: c.id,
        status: c.status,
        person_name: contact?.data_json?.full_name ?? null,
        company_name: contact?.data_json?.company_name ?? null,
        profile_url: c.profile_url,
        profile_username: c.profile_username,
        whatsapp_status: c.whatsapp_status,
        created_at: c.created_at,
      };
    }),
  );
  res.json({ cards: rows });
});

router.post("/cards", async (req: AuthRequest, res) => {
  const card = await cardDb.createScannedCard(req.userId!);
  res.status(201).json({ id: card.id });
});

router.get("/cards/:id", async (req: AuthRequest, res) => {
  const record = await loadFullCard(String(req.params.id));
  if (!record || record.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(record);
});

router.delete("/cards/:id", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const deleted = await cardDb.deleteScannedCard(id, req.userId!);
  if (!deleted) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ ok: true });
});

router.post("/cards/:id/upload", cardUpload.single("file"), async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  const side = req.body.side === "back" ? "back" : "front";
  const url = `/uploads/${req.file.filename}`;
  await cardDb.upsertCardImage(id, side, url);
  res.json({ side, url });
});

router.post("/cards/:id/process", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  try {
    const result = await runProcessingPipeline(id);
    const record = await loadFullCard(id);
    res.json({ ...result, card: record });
  } catch (err) {
    await cardDb.updateScannedCard(id, {
      status: "failed",
      error_message: (err as Error).message,
    });
    await cardDb.addProcessingLog(id, card.stage, "failed", (err as Error).message);
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/cards/:id/extracted", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const parsed = extractedSchema.safeParse(normalizeExtractedPayload(req.body));
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }
  const existing = await cardDb.findExtractedContact(id);
  await cardDb.upsertExtractedContact(
    id,
    { ...(existing?.data_json ?? {}), ...parsed.data } as ExtractedContactData,
    existing?.confidence_json,
    existing?.conflicts_json,
    existing?.qr_data_json,
    existing?.design_json,
  );
  await cardDb.updateScannedCard(id, { reviewed_at: new Date() });
  const record = await loadFullCard(id);
  res.json(record);
});

router.post("/cards/:id/select-logo", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const logoId = String(req.body.logo_id ?? "");
  if (!logoId) {
    res.status(400).json({ error: "logo_id required" });
    return;
  }
  await cardDb.selectLogo(id, logoId);
  const record = await loadFullCard(id);
  res.json(record);
});

const cropLogoSchema = z.object({
  side: z.enum(["front", "back"]),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0.01).max(1),
  height: z.number().min(0.01).max(1),
});

router.post("/cards/:id/crop-logo", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const parsed = cropLogoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }

  const images = await cardDb.listCardImages(id);
  const image = images.find((img) => img.side === parsed.data.side);
  if (!image) {
    res.status(400).json({ error: `No ${parsed.data.side} card image uploaded` });
    return;
  }

  const sourceUrl = image.processed_url ?? image.original_url;
  const { cropLogoRegion, upscaleLogo } = await import("../../services/card-scanner/CardImageProcessingService.js");
  const bbox = {
    x: parsed.data.x,
    y: parsed.data.y,
    width: parsed.data.width,
    height: parsed.data.height,
  };
  const cropped = await cropLogoRegion(sourceUrl, bbox);
  const cleaned = await upscaleLogo(cropped);
  const logo = await cardDb.createExtractedLogo({
    scannedCardId: id,
    originalUrl: cropped,
    cleanedUrl: cleaned,
    bbox,
    label: "Selected from card",
  });
  await cardDb.selectLogo(id, logo.id);
  const record = await loadFullCard(id);
  res.json(record);
});

router.post("/cards/:id/upload-logo", cardUpload.single("file"), async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  const url = `/uploads/${req.file.filename}`;
  const logo = await cardDb.createExtractedLogo({
    scannedCardId: id,
    originalUrl: url,
    cleanedUrl: url,
    label: "Uploaded logo",
  });
  await cardDb.selectLogo(id, logo.id);
  const record = await loadFullCard(id);
  res.json(record);
});

router.get("/cards/:id/duplicates", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const contact = await cardDb.findExtractedContact(id);
  if (!contact) {
    res.json({ duplicates: [] });
    return;
  }
  const { findDuplicateProfiles } = await import("../../services/card-scanner/duplicate-detection.js");
  const duplicates = await findDuplicateProfiles(contact.data_json);
  res.json({ duplicates });
});

router.post("/cards/:id/create-profile", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const parsed = createProfileSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message });
    return;
  }

  if (card.generated_user_id && card.profile_url) {
    const record = await loadFullCard(id);
    res.json({
      profile_url: card.profile_url,
      username: card.profile_username ?? "",
      email: "",
      temporary_password: null,
      activation_url: buildActivationUrl(card.profile_username ?? "", card.activation_token),
      card: record,
    });
    return;
  }

  const contact = await cardDb.findExtractedContact(id);
  const extracted = normalizeExtractedPayload(contact?.data_json ?? {}) as ExtractedContactData;
  if (!contact?.data_json || !extracted.full_name?.trim()) {
    res.status(400).json({ error: "No extracted data — process the card first or enter a name" });
    return;
  }

  const logos = await cardDb.listLogos(id);
  const selected = logos.find((l) => l.is_selected) ?? logos[0];
  const avatarUrl = selected?.cleaned_url ?? selected?.original_url ?? null;

  const username = slugifyUsername(parsed.data.username_override!);
  const email = parsed.data.email_override!.trim().toLowerCase();
  if (!parsed.data.use_existing_user_id) {
    const existing = await users.findUserByEmailOrUsername(email, username);
    if (existing) {
      res.status(409).json({ error: "Email or username already in use" });
      return;
    }
  }

  try {
    const result = await createProfileFromCard({
      extracted: { ...extracted, email },
      design: contact.design_json,
      avatarUrl,
      operatorUserId: req.userId!,
      useExistingUserId: parsed.data.use_existing_user_id ?? null,
      emailOverride: email,
      usernameOverride: username,
    });

    await cardDb.updateScannedCard(id, {
      status: "profile_created",
      stage: "profile_creation",
      generated_user_id: result.userId,
      profile_username: result.username,
      profile_url: result.profileUrl,
      activation_token: result.activationToken,
      profile_created_at: new Date(),
    });
    await cardDb.addProcessingLog(id, "profile_creation", "completed");

    const record = await loadFullCard(id);
    res.status(201).json({
      profile_url: result.profileUrl,
      username: result.username,
      email: result.email,
      temporary_password: result.temporaryPassword,
      activation_url: buildActivationUrl(result.username, result.activationToken),
      card: record,
    });
  } catch (err) {
    await cardDb.updateScannedCard(id, { status: "failed", error_message: (err as Error).message });
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/cards/:id/repair-profile", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (!card.generated_user_id) {
    res.status(400).json({ error: "Create profile first" });
    return;
  }

  const contact = await cardDb.findExtractedContact(id);
  const extracted = normalizeExtractedPayload(contact?.data_json ?? {}) as ExtractedContactData;
  const user = await users.findUserById(card.generated_user_id);
  const loginEmail = user?.email ?? extracted.email ?? "";

  try {
    await repairCardScannerProfile(card.generated_user_id, extracted, contact?.design_json ?? null, loginEmail);

    if (req.userId) {
      await ensurePartnerLinkForScannedCard(req.userId, card.generated_user_id);
    }

    const record = await loadFullCard(id);
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/cards/:id/whatsapp", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  if (!card.generated_user_id || !card.profile_url) {
    res.status(400).json({ error: "Create profile first" });
    return;
  }

  const contact = await cardDb.findExtractedContact(id);
  const phone = String(req.body.phone ?? contact?.data_json?.whatsapp ?? contact?.data_json?.mobile ?? "");
  const user = await users.findUserById(card.generated_user_id);
  const loginUrl = buildActivationUrl(card.profile_username ?? user?.username ?? "", card.activation_token);
  const message = buildWhatsAppMessage({
    fullName: contact?.data_json?.full_name ?? user?.display_name ?? "there",
    profileUrl: card.profile_url,
    loginUrl,
    temporaryPassword: null,
  });

  const delivery = await sendWhatsAppMessage({ phone, message });
  const log = await cardDb.createWhatsAppLog({
    scannedCardId: id,
    phone,
    message,
    status: delivery.status === "sent" ? "sent" : delivery.status === "pending_manual" ? "pending" : "failed",
    provider: delivery.provider ?? null,
    errorMessage: delivery.error ?? null,
    waUrl: delivery.wa_url ?? null,
  });

  const whatsappStatus = delivery.status === "sent" ? "sent" : delivery.status === "pending_manual" ? "ready" : "failed";
  await cardDb.updateScannedCard(id, {
    whatsapp_status: whatsappStatus,
    whatsapp_phone: phone,
    status: delivery.status === "sent" ? "whatsapp_sent" : card.status,
  });

  res.json({ delivery, log, wa_url: delivery.wa_url });
});

router.post("/cards/:id/whatsapp/confirm", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  await cardDb.updateScannedCard(id, { whatsapp_status: "sent", status: "whatsapp_sent" });
  res.json({ ok: true });
});

router.post("/cards/:id/regenerate-credentials", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId || !card.generated_user_id) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const creds = await regenerateCredentials(card.generated_user_id);
  await cardDb.updateScannedCard(id, { activation_token: creds.activationToken });
  res.json({
    temporary_password: creds.temporaryPassword,
    activation_url: buildActivationUrl(card.profile_username ?? "", creds.activationToken),
  });
});

router.post("/cards/:id/retry", async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const card = await cardDb.findScannedCardById(id);
  if (!card || card.operator_user_id !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const stage = String(req.body.stage ?? "full");
  try {
    const result = await retryStage(id, stage);
    const record = await loadFullCard(id);
    res.json({ ...result, card: record });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;

import { execute, newId, query, queryOne, type SqlParams } from "../../lib/db.js";
import fs from "fs";
import type {
  CardStage,
  CardStatus,
  ExtractedContactData,
  FieldConfidence,
  FieldConflict,
  CardDesignAnalysis,
} from "../../services/card-scanner/types.js";

export type ScannedCardRow = {
  id: string;
  operator_user_id: string;
  status: CardStatus;
  stage: CardStage;
  generated_user_id: string | null;
  profile_username: string | null;
  profile_url: string | null;
  duplicate_match_user_id: string | null;
  whatsapp_status: string;
  whatsapp_phone: string | null;
  activation_token: string | null;
  selected_logo_id: string | null;
  error_message: string | null;
  created_at: Date;
  updated_at: Date;
  processed_at: Date | null;
  reviewed_at: Date | null;
  profile_created_at: Date | null;
};

export type ScannedCardImageRow = {
  id: string;
  scanned_card_id: string;
  side: "front" | "back";
  original_url: string;
  processed_url: string | null;
  created_at: Date;
};

export type ExtractedContactRow = {
  id: string;
  scanned_card_id: string;
  data_json: ExtractedContactData;
  confidence_json: FieldConfidence | null;
  conflicts_json: FieldConflict[] | null;
  qr_data_json: Record<string, string> | null;
  design_json: CardDesignAnalysis | null;
  created_at: Date;
  updated_at: Date;
};

export type ExtractedLogoRow = {
  id: string;
  scanned_card_id: string;
  original_url: string;
  cleaned_url: string | null;
  bbox_json: { x: number; y: number; width: number; height: number } | null;
  is_selected: number;
  is_primary: number;
  label: string | null;
  created_at: Date;
};

export type ProcessingLogRow = {
  id: string;
  scanned_card_id: string;
  stage: string;
  status: string;
  message: string | null;
  created_at: Date;
};

export type WhatsAppLogRow = {
  id: string;
  scanned_card_id: string;
  phone: string;
  message: string;
  status: string;
  provider: string | null;
  provider_ref: string | null;
  error_message: string | null;
  wa_url: string | null;
  created_at: Date;
};

function parseJson<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export async function createScannedCard(operatorUserId: string) {
  const id = newId();
  await execute(
    `INSERT INTO scanned_cards (id, operator_user_id, status, stage) VALUES (?, ?, 'uploaded', 'upload')`,
    [id, operatorUserId],
  );
  return (await findScannedCardById(id))!;
}

export async function findScannedCardById(id: string) {
  return queryOne<ScannedCardRow>("SELECT * FROM scanned_cards WHERE id = ?", [id]);
}

export async function countProfilesCreatedByOperator(operatorUserId: string) {
  const row = await queryOne<{ c: number }>(
    `SELECT COUNT(*) AS c FROM scanned_cards WHERE operator_user_id = ? AND generated_user_id IS NOT NULL`,
    [operatorUserId],
  );
  return row?.c ?? 0;
}

export async function listGeneratedUserIdsForOperator(operatorUserId: string) {
  return query<{ generated_user_id: string }>(
    `SELECT DISTINCT generated_user_id FROM scanned_cards
     WHERE operator_user_id = ? AND generated_user_id IS NOT NULL`,
    [operatorUserId],
  );
}

function uploadUrlToLocalPath(url: string, uploadDir: string): string | null {
  if (!url.startsWith("/uploads/")) return null;
  const filename = url.slice("/uploads/".length);
  if (!filename || filename.includes("..") || filename.includes("/")) return null;
  return `${uploadDir}/${filename}`;
}

export async function deleteScannedCard(id: string, operatorUserId: string) {
  const card = await findScannedCardById(id);
  if (!card || card.operator_user_id !== operatorUserId) return false;

  const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";
  const images = await listCardImages(id);
  const logos = await listLogos(id);
  const filePaths = new Set<string>();
  for (const img of images) {
    const original = uploadUrlToLocalPath(img.original_url, uploadDir);
    const processed = img.processed_url ? uploadUrlToLocalPath(img.processed_url, uploadDir) : null;
    if (original) filePaths.add(original);
    if (processed) filePaths.add(processed);
  }
  for (const logo of logos) {
    const original = uploadUrlToLocalPath(logo.original_url, uploadDir);
    const cleaned = logo.cleaned_url ? uploadUrlToLocalPath(logo.cleaned_url, uploadDir) : null;
    if (original) filePaths.add(original);
    if (cleaned) filePaths.add(cleaned);
  }

  await execute("DELETE FROM scanned_cards WHERE id = ? AND operator_user_id = ?", [id, operatorUserId]);

  for (const filePath of filePaths) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore missing files
    }
  }

  return true;
}

export async function findScannedCardByGeneratedUserId(userId: string) {
  return queryOne<ScannedCardRow>(
    "SELECT * FROM scanned_cards WHERE generated_user_id = ? ORDER BY profile_created_at DESC LIMIT 1",
    [userId],
  );
}

export async function updateScannedCard(id: string, fields: Partial<{
  status: CardStatus;
  stage: CardStage;
  generated_user_id: string | null;
  profile_username: string | null;
  profile_url: string | null;
  duplicate_match_user_id: string | null;
  whatsapp_status: string;
  whatsapp_phone: string | null;
  activation_token: string | null;
  selected_logo_id: string | null;
  error_message: string | null;
  processed_at: Date | null;
  reviewed_at: Date | null;
  profile_created_at: Date | null;
}>) {
  const sets: string[] = [];
  const params: SqlParams = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      params.push(value as SqlParams[number]);
    }
  }
  if (sets.length === 0) return findScannedCardById(id);
  params.push(id);
  await execute(`UPDATE scanned_cards SET ${sets.join(", ")} WHERE id = ?`, params);
  return findScannedCardById(id);
}

export async function upsertCardImage(scannedCardId: string, side: "front" | "back", originalUrl: string) {
  const existing = await queryOne<ScannedCardImageRow>(
    "SELECT * FROM scanned_card_images WHERE scanned_card_id = ? AND side = ?",
    [scannedCardId, side],
  );
  if (existing) {
    await execute(
      "UPDATE scanned_card_images SET original_url = ?, processed_url = NULL WHERE id = ?",
      [originalUrl, existing.id],
    );
    return (await queryOne<ScannedCardImageRow>("SELECT * FROM scanned_card_images WHERE id = ?", [existing.id]))!;
  }
  const id = newId();
  await execute(
    "INSERT INTO scanned_card_images (id, scanned_card_id, side, original_url) VALUES (?, ?, ?, ?)",
    [id, scannedCardId, side, originalUrl],
  );
  return (await queryOne<ScannedCardImageRow>("SELECT * FROM scanned_card_images WHERE id = ?", [id]))!;
}

export async function updateCardImageProcessed(id: string, processedUrl: string) {
  await execute("UPDATE scanned_card_images SET processed_url = ? WHERE id = ?", [processedUrl, id]);
}

export async function listCardImages(scannedCardId: string) {
  return query<ScannedCardImageRow>(
    "SELECT * FROM scanned_card_images WHERE scanned_card_id = ? ORDER BY side ASC",
    [scannedCardId],
  );
}

export async function upsertExtractedContact(
  scannedCardId: string,
  data: ExtractedContactData,
  confidence?: FieldConfidence | null,
  conflicts?: FieldConflict[] | null,
  qrData?: Record<string, string> | null,
  design?: CardDesignAnalysis | null,
) {
  const existing = await queryOne<ExtractedContactRow>(
    "SELECT * FROM extracted_contacts WHERE scanned_card_id = ?",
    [scannedCardId],
  );
  if (existing) {
    await execute(
      `UPDATE extracted_contacts SET data_json = ?, confidence_json = ?, conflicts_json = ?, qr_data_json = ?, design_json = ? WHERE id = ?`,
      [
        JSON.stringify(data),
        confidence ? JSON.stringify(confidence) : null,
        conflicts?.length ? JSON.stringify(conflicts) : null,
        qrData ? JSON.stringify(qrData) : null,
        design ? JSON.stringify(design) : null,
        existing.id,
      ],
    );
    return (await findExtractedContact(scannedCardId))!;
  }
  const id = newId();
  await execute(
    `INSERT INTO extracted_contacts (id, scanned_card_id, data_json, confidence_json, conflicts_json, qr_data_json, design_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      scannedCardId,
      JSON.stringify(data),
      confidence ? JSON.stringify(confidence) : null,
      conflicts?.length ? JSON.stringify(conflicts) : null,
      qrData ? JSON.stringify(qrData) : null,
      design ? JSON.stringify(design) : null,
    ],
  );
  return (await findExtractedContact(scannedCardId))!;
}

export async function findExtractedContact(scannedCardId: string) {
  const row = await queryOne<ExtractedContactRow & { data_json: unknown }>(
    "SELECT * FROM extracted_contacts WHERE scanned_card_id = ?",
    [scannedCardId],
  );
  if (!row) return null;
  return {
    ...row,
    data_json: parseJson(row.data_json, {} as ExtractedContactData),
    confidence_json: parseJson(row.confidence_json, null),
    conflicts_json: parseJson(row.conflicts_json, null),
    qr_data_json: parseJson(row.qr_data_json, null),
    design_json: parseJson(row.design_json, null),
  };
}

export async function createExtractedLogo(data: {
  scannedCardId: string;
  originalUrl: string;
  cleanedUrl?: string | null;
  bbox?: { x: number; y: number; width: number; height: number } | null;
  label?: string | null;
  isPrimary?: boolean;
}) {
  const id = newId();
  await execute(
    `INSERT INTO extracted_logos (id, scanned_card_id, original_url, cleaned_url, bbox_json, is_primary, label)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.scannedCardId,
      data.originalUrl,
      data.cleanedUrl ?? null,
      data.bbox ? JSON.stringify(data.bbox) : null,
      data.isPrimary ? 1 : 0,
      data.label ?? null,
    ],
  );
  return (await findLogoById(id))!;
}

export async function findLogoById(id: string) {
  const row = await queryOne<ExtractedLogoRow & { bbox_json: unknown }>(
    "SELECT * FROM extracted_logos WHERE id = ?",
    [id],
  );
  if (!row) return null;
  return { ...row, bbox_json: parseJson(row.bbox_json, null) };
}

export async function listLogos(scannedCardId: string) {
  const rows = await query<ExtractedLogoRow & { bbox_json: unknown }>(
    "SELECT * FROM extracted_logos WHERE scanned_card_id = ? ORDER BY is_primary DESC, created_at ASC",
    [scannedCardId],
  );
  return rows.map((row) => ({ ...row, bbox_json: parseJson(row.bbox_json, null) }));
}

export async function selectLogo(scannedCardId: string, logoId: string) {
  await execute("UPDATE extracted_logos SET is_selected = 0 WHERE scanned_card_id = ?", [scannedCardId]);
  await execute("UPDATE extracted_logos SET is_selected = 1 WHERE id = ? AND scanned_card_id = ?", [logoId, scannedCardId]);
  await updateScannedCard(scannedCardId, { selected_logo_id: logoId });
}

export async function addProcessingLog(scannedCardId: string, stage: string, status: string, message?: string) {
  const id = newId();
  await execute(
    "INSERT INTO card_processing_logs (id, scanned_card_id, stage, status, message) VALUES (?, ?, ?, ?, ?)",
    [id, scannedCardId, stage, status, message ?? null],
  );
}

export async function listProcessingLogs(scannedCardId: string) {
  return query<ProcessingLogRow>(
    "SELECT * FROM card_processing_logs WHERE scanned_card_id = ? ORDER BY created_at ASC",
    [scannedCardId],
  );
}

export async function createWhatsAppLog(data: {
  scannedCardId: string;
  phone: string;
  message: string;
  status: string;
  provider?: string | null;
  providerRef?: string | null;
  errorMessage?: string | null;
  waUrl?: string | null;
}) {
  const id = newId();
  await execute(
    `INSERT INTO whatsapp_delivery_logs (id, scanned_card_id, phone, message, status, provider, provider_ref, error_message, wa_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.scannedCardId,
      data.phone,
      data.message,
      data.status,
      data.provider ?? null,
      data.providerRef ?? null,
      data.errorMessage ?? null,
      data.waUrl ?? null,
    ],
  );
  return (await queryOne<WhatsAppLogRow>("SELECT * FROM whatsapp_delivery_logs WHERE id = ?", [id]))!;
}

export async function listWhatsAppLogs(scannedCardId: string) {
  return query<WhatsAppLogRow>(
    "SELECT * FROM whatsapp_delivery_logs WHERE scanned_card_id = ? ORDER BY created_at DESC",
    [scannedCardId],
  );
}

export type CardListFilters = {
  operatorUserId: string;
  q?: string;
  status?: string;
  whatsappStatus?: string;
  fromDate?: string;
  toDate?: string;
  limit?: number;
  offset?: number;
};

export async function listScannedCards(filters: CardListFilters) {
  const where: string[] = ["operator_user_id = ?"];
  const params: SqlParams = [filters.operatorUserId];

  if (filters.status) {
    where.push("status = ?");
    params.push(filters.status);
  }
  if (filters.whatsappStatus) {
    where.push("whatsapp_status = ?");
    params.push(filters.whatsappStatus);
  }
  if (filters.fromDate) {
    where.push("created_at >= ?");
    params.push(filters.fromDate);
  }
  if (filters.toDate) {
    where.push("created_at <= ?");
    params.push(filters.toDate);
  }
  if (filters.q?.trim()) {
    const q = `%${filters.q.trim().toLowerCase()}%`;
    where.push(
      `(EXISTS (SELECT 1 FROM extracted_contacts ec WHERE ec.scanned_card_id = scanned_cards.id AND (
        LOWER(JSON_UNQUOTE(JSON_EXTRACT(ec.data_json, '$.full_name'))) LIKE ?
        OR LOWER(JSON_UNQUOTE(JSON_EXTRACT(ec.data_json, '$.company_name'))) LIKE ?
        OR LOWER(JSON_UNQUOTE(JSON_EXTRACT(ec.data_json, '$.email'))) LIKE ?
        OR LOWER(JSON_UNQUOTE(JSON_EXTRACT(ec.data_json, '$.mobile'))) LIKE ?
      )))`,
    );
    params.push(q, q, q, q);
  }

  const limit = Math.min(filters.limit ?? 50, 100);
  const offset = filters.offset ?? 0;
  params.push(limit, offset);

  return query<ScannedCardRow>(
    `SELECT * FROM scanned_cards WHERE ${where.join(" AND ")} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    params,
  );
}

export async function getDashboardStats(operatorUserId: string) {
  const row = await queryOne<{
    total: number;
    profiles_created: number;
    needs_review: number;
    whatsapp_sent: number;
    activated: number;
  }>(
    `SELECT
      COUNT(*) AS total,
      SUM(status IN ('profile_created', 'whatsapp_sent', 'activated')) AS profiles_created,
      SUM(status = 'needs_review') AS needs_review,
      SUM(whatsapp_status = 'sent') AS whatsapp_sent,
      SUM(status = 'activated') AS activated
     FROM scanned_cards WHERE operator_user_id = ?`,
    [operatorUserId],
  );
  return {
    cards_scanned: row?.total ?? 0,
    profiles_created: Number(row?.profiles_created ?? 0),
    awaiting_review: Number(row?.needs_review ?? 0),
    whatsapp_sent: Number(row?.whatsapp_sent ?? 0),
    activated: Number(row?.activated ?? 0),
  };
}

export function formatCardRecord(
  card: ScannedCardRow,
  contact: ExtractedContactRow | null,
  images: ScannedCardImageRow[],
  logos: ExtractedLogoRow[],
) {
  return {
    id: card.id,
    operator_user_id: card.operator_user_id,
    status: card.status,
    stage: card.stage,
    generated_user_id: card.generated_user_id,
    profile_username: card.profile_username,
    profile_url: card.profile_url,
    duplicate_match_user_id: card.duplicate_match_user_id,
    whatsapp_status: card.whatsapp_status,
    whatsapp_phone: card.whatsapp_phone,
    error_message: card.error_message,
    created_at: card.created_at,
    updated_at: card.updated_at,
    processed_at: card.processed_at,
    reviewed_at: card.reviewed_at,
    profile_created_at: card.profile_created_at,
    extracted: contact
      ? {
          data: contact.data_json,
          confidence: contact.confidence_json,
          conflicts: contact.conflicts_json,
          qr_data: contact.qr_data_json,
          design: contact.design_json,
        }
      : null,
    images: images.map((img) => ({
      id: img.id,
      side: img.side,
      original_url: img.original_url,
      processed_url: img.processed_url,
    })),
    logos: logos.map((logo) => ({
      id: logo.id,
      original_url: logo.original_url,
      cleaned_url: logo.cleaned_url,
      bbox: logo.bbox_json,
      is_selected: Boolean(logo.is_selected),
      is_primary: Boolean(logo.is_primary),
      label: logo.label,
    })),
    person_name: contact?.data_json?.full_name ?? null,
    company_name: contact?.data_json?.company_name ?? null,
  };
}

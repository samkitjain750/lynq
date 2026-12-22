import * as cardDb from "../../db/card-scanner/index.js";
import { processCardImage } from "./CardImageProcessingService.js";
import { detectQrCodes, mergeQrIntoExtracted } from "./CardOCRService.js";
import { extractFromCardImages, validateExtracted } from "./CardExtractionService.js";
import { extractLogos } from "./LogoExtractionService.js";
import { findDuplicateProfiles } from "./duplicate-detection.js";
import { reconcileExtractedPhones } from "./phone-normalize.js";
import { coerceAdditionalContacts } from "./additional-contacts.js";
import type { ExtractedContactData, FieldConflict } from "./types.js";

export async function runProcessingPipeline(scannedCardId: string) {
  const card = await cardDb.findScannedCardById(scannedCardId);
  if (!card) throw new Error("Card not found");

  await cardDb.updateScannedCard(scannedCardId, { status: "processing", stage: "image_processing", error_message: null });

  const images = await cardDb.listCardImages(scannedCardId);
  const front = images.find((i) => i.side === "front");
  if (!front) throw new Error("Front image required");

  await cardDb.addProcessingLog(scannedCardId, "image_processing", "started", "Preparing card...");
  const processedUrls: string[] = [];
  for (const img of images) {
    const processed = await processCardImage(img.processed_url ?? img.original_url);
    await cardDb.updateCardImageProcessed(img.id, processed);
    processedUrls.push(processed);
  }
  await cardDb.addProcessingLog(scannedCardId, "image_processing", "completed");

  await cardDb.updateScannedCard(scannedCardId, { stage: "ocr" });
  await cardDb.addProcessingLog(scannedCardId, "ocr", "started", "Reading information...");

  const imageUrls = images.map((img, idx) => processedUrls[idx] ?? img.original_url);
  const sides = images.map((img) => img.side);
  const extraction = await extractFromCardImages(imageUrls);
  await cardDb.addProcessingLog(scannedCardId, "ocr", "completed");

  await cardDb.updateScannedCard(scannedCardId, { stage: "qr_detection" });
  await cardDb.addProcessingLog(scannedCardId, "qr_detection", "started");
  const qrResults = await detectQrCodes(imageUrls);
  const flatForQr = Object.fromEntries(
    Object.entries(extraction.data).map(([k, v]) => [k, typeof v === "string" ? v : Array.isArray(v) ? v.join(", ") : null]),
  ) as Record<string, string | null>;
  const { merged, conflicts: qrConflicts } = mergeQrIntoExtracted(flatForQr, qrResults);
  let mergedData = { ...extraction.data, ...merged } as ExtractedContactData;
  mergedData.additional_contacts = coerceAdditionalContacts(mergedData.additional_contacts);
  mergedData = reconcileExtractedPhones(mergedData);
  await cardDb.addProcessingLog(scannedCardId, "qr_detection", "completed");

  await cardDb.updateScannedCard(scannedCardId, { stage: "logo_detection" });
  await cardDb.addProcessingLog(scannedCardId, "logo_detection", "started", "Analyzing card...");
  await extractLogos(scannedCardId, imageUrls, sides, extraction.logoRegions);
  await cardDb.addProcessingLog(scannedCardId, "logo_detection", "completed");

  const validation = validateExtracted(mergedData);
  const duplicates = await findDuplicateProfiles(mergedData);

  const allConflicts: FieldConflict[] = qrConflicts.map((c) => ({
    field: c.field,
    ocr_value: c.ocr_value,
    qr_value: c.qr_value,
    message: "QR code value differs from OCR",
  }));

  await cardDb.upsertExtractedContact(
    scannedCardId,
    mergedData,
    extraction.confidence,
    allConflicts,
    qrResults.length ? Object.fromEntries(qrResults.flatMap((q) => Object.entries(q.parsed))) : null,
    extraction.design,
  );

  await cardDb.updateScannedCard(scannedCardId, {
    status: "needs_review",
    stage: "review",
    processed_at: new Date(),
    duplicate_match_user_id: duplicates[0]?.user_id ?? null,
    error_message: validation.warnings.length ? validation.warnings.join(" ") : null,
  });
  await cardDb.addProcessingLog(scannedCardId, "review", "ready", "Ready for operator review");

  return {
    data: mergedData,
    confidence: extraction.confidence,
    conflicts: allConflicts,
    duplicates,
    warnings: validation.warnings,
  };
}

export async function retryStage(scannedCardId: string, stage: string) {
  if (stage === "processing" || stage === "full") {
    return runProcessingPipeline(scannedCardId);
  }
  throw new Error(`Retry not supported for stage: ${stage}`);
}

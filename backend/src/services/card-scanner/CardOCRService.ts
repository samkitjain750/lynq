import jsQRModule from "jsqr";
import { getImageRawPixels } from "./CardImageProcessingService.js";

type JsQrFn = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
) => { data: string } | null;

const jsQR = jsQRModule as unknown as JsQrFn;

export type QrDecodeResult = {
  raw: string;
  parsed: Record<string, string>;
};

function parseQrPayload(data: string): Record<string, string> {
  const out: Record<string, string> = { raw: data };
  const trimmed = data.trim();

  if (/^https?:\/\//i.test(trimmed)) {
    out.url = trimmed;
    if (/wa\.me|whatsapp/i.test(trimmed)) out.whatsapp = trimmed;
    if (/linkedin\.com/i.test(trimmed)) out.linkedin = trimmed;
    if (/instagram\.com/i.test(trimmed)) out.instagram = trimmed;
    if (/facebook\.com/i.test(trimmed)) out.facebook = trimmed;
    if (/twitter\.com|x\.com/i.test(trimmed)) out.twitter = trimmed;
    if (/youtube\.com/i.test(trimmed)) out.youtube = trimmed;
    return out;
  }

  if (/^mailto:/i.test(trimmed)) {
    out.email = trimmed.replace(/^mailto:/i, "").split("?")[0] ?? trimmed;
    return out;
  }

  if (/^tel:/i.test(trimmed)) {
    out.phone = trimmed.replace(/^tel:/i, "");
    return out;
  }

  if (trimmed.includes("@") && !trimmed.includes(" ")) {
    out.email = trimmed;
    return out;
  }

  return out;
}

export async function detectQrCodes(imageUrls: string[]): Promise<QrDecodeResult[]> {
  const results: QrDecodeResult[] = [];
  for (const url of imageUrls) {
    try {
      const { data, width, height } = await getImageRawPixels(url);
      const code = jsQR(data, width, height);
      if (code?.data) {
        results.push({ raw: code.data, parsed: parseQrPayload(code.data) });
      }
    } catch {
      // skip unreadable image
    }
  }
  return results;
}

export function mergeQrIntoExtracted(
  extracted: Record<string, string | null | undefined>,
  qrResults: QrDecodeResult[],
): { merged: Record<string, string | null>; conflicts: { field: string; ocr_value: string | null; qr_value: string | null }[] } {
  const merged = { ...extracted } as Record<string, string | null>;
  const conflicts: { field: string; ocr_value: string | null; qr_value: string | null }[] = [];

  const fieldMap: Record<string, keyof typeof merged> = {
    url: "website",
    website: "website",
    email: "email",
    phone: "mobile",
    whatsapp: "whatsapp",
    linkedin: "linkedin",
    instagram: "instagram",
    facebook: "facebook",
    twitter: "twitter",
    youtube: "youtube",
  };

  for (const qr of qrResults) {
    for (const [qrKey, qrVal] of Object.entries(qr.parsed)) {
      if (qrKey === "raw") continue;
      const field = fieldMap[qrKey] ?? qrKey;
      const existing = merged[field] ?? null;
      if (!existing) {
        merged[field] = qrVal;
      } else if (existing.trim().toLowerCase() !== qrVal.trim().toLowerCase()) {
        conflicts.push({ field, ocr_value: existing, qr_value: qrVal });
      }
    }
  }

  return { merged, conflicts };
}

import { api } from "@/lib/api";
import { qrScanUrl } from "@/lib/platform";
import type { ExportFormat, QrContentType, QrStudioState, Resolution } from "../types";
import { buildQrPayload } from "./content-payload";
import { toDesignSnapshot } from "./design-snapshot";
import { exportQr } from "./export";

function mapQrType(type: QrContentType): "business" | "review" | "whatsapp" | "custom" {
  if (type === "whatsapp") return "whatsapp";
  return "custom";
}

function defaultLabel(state: QrStudioState): string {
  const { contentType, fields } = state;
  let raw = "";
  switch (contentType) {
    case "url":
      raw = fields.url || "Website";
      break;
    case "vcard":
      raw = "Contact card";
      break;
    case "phone":
      raw = fields.phone || "Phone";
      break;
    case "email":
      raw = fields.email || "Email";
      break;
    case "whatsapp":
      raw = fields.whatsappPhone ? `WhatsApp ${fields.whatsappPhone}` : "WhatsApp";
      break;
    default:
      raw = "QR code";
  }
  return raw.slice(0, 120);
}

/**
 * Download the designed QR. When Dynamic is on, creates a trackable asset in
 * My QR codes (including design styles) and encodes the scan URL so analytics work.
 */
export async function generateAndSaveQr(
  state: QrStudioState,
  format: ExportFormat,
  resolution: Resolution,
): Promise<{ saved: boolean; id?: string }> {
  const destination = buildQrPayload(state.contentType, state.fields).trim();
  if (!destination) {
    throw new Error("Add a destination before generating");
  }

  if (!state.isDynamic) {
    await exportQr(state, format, resolution);
    return { saved: false };
  }

  if (destination.length > 500) {
    throw new Error("Destination is too long to save — shorten it or turn off Dynamic QR");
  }

  const { data } = await api.post<{ id: string }>("/platform/qr", {
    qr_type: mapQrType(state.contentType),
    label: defaultLabel(state),
    target_path: destination,
    design_json: toDesignSnapshot(state),
  });

  await exportQr(state, format, resolution, {
    dataOverride: qrScanUrl(data.id),
  });

  return { saved: true, id: data.id };
}

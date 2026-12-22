import type { QrContentFields, QrContentType } from "../types";

export function buildQrPayload(type: QrContentType, fields: QrContentFields): string {
  switch (type) {
    case "url":
      return fields.url.trim() || "https://ly-nq.it";
    case "phone":
      return `tel:${fields.phone.replace(/\s/g, "")}`;
    case "email": {
      const params = new URLSearchParams();
      if (fields.emailSubject) params.set("subject", fields.emailSubject);
      if (fields.emailBody) params.set("body", fields.emailBody);
      const q = params.toString();
      return `mailto:${fields.email}${q ? `?${q}` : ""}`;
    }
    case "whatsapp": {
      const phone = fields.whatsappPhone.replace(/\D/g, "");
      const text = fields.whatsappMessage
        ? `?text=${encodeURIComponent(fields.whatsappMessage)}`
        : "";
      return `https://wa.me/${phone}${text}`;
    }
    case "vcard":
      // Point at the live VCF download — contact updates stay in sync without regenerating the QR
      return fields.vcardUrl.trim() || fields.url.trim() || "https://ly-nq.it";
    default:
      return fields.url || "https://ly-nq.it";
  }
}

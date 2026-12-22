import { buildLinkUrl, buildSocialUrl } from "@/lib/contact-urls";

export function isWhatsAppUrl(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  if (!s) return false;
  if (s.includes("wa.me") || s.includes("api.whatsapp.com") || s.includes("whatsapp.com/send")) return true;
  try {
    const host = new URL(s.startsWith("http") ? s : `https://${s}`).hostname.replace(/^www\./, "");
    return host === "wa.me" || host === "api.whatsapp.com" || host === "web.whatsapp.com";
  } catch {
    return false;
  }
}

export function parseWhatsAppUrl(raw: string): { phone: string; message: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { phone: "", message: "" };
  try {
    const u = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    const host = u.hostname.replace(/^www\./, "");
    let phone = "";
    if (host === "wa.me") {
      phone = u.pathname.replace(/^\//, "").split("/")[0].replace(/\D/g, "");
    } else {
      phone = (u.searchParams.get("phone") ?? "").replace(/\D/g, "");
    }
    const message = decodeURIComponent(u.searchParams.get("text") ?? "");
    return { phone, message };
  } catch {
    const phone = trimmed.match(/wa\.me\/(\d+)/i)?.[1] ?? "";
    const textMatch = trimmed.match(/[?&]text=([^&]*)/i);
    const message = textMatch ? decodeURIComponent(textMatch[1]) : "";
    return { phone, message };
  }
}

export function buildWhatsAppUrl(phone: string, message?: string | null): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  const base = `https://wa.me/${digits}`;
  const msg = message?.trim();
  if (!msg) return base;
  return `${base}?text=${encodeURIComponent(msg)}`;
}

/** Display value for https:// prefixed inputs (no query string). */
export function whatsappPathInput(raw: string): string {
  const full = buildLinkUrl(raw);
  if (!isWhatsAppUrl(full)) return raw.split("?")[0].replace(/^https?:\/\//i, "");
  const { phone } = parseWhatsAppUrl(full);
  return phone ? `wa.me/${phone}` : raw.split("?")[0].replace(/^https?:\/\//i, "");
}

export function buildSocialWhatsAppUrl(
  pathInput: string,
  useMessage: boolean,
  message: string,
): string {
  const base = buildSocialUrl("whatsapp", pathInput);
  if (!base) return "";
  const { phone } = parseWhatsAppUrl(base);
  return buildWhatsAppUrl(phone, useMessage ? message : null);
}

export function finalizeLinkUrl(
  input: string,
  options?: { whatsappMessage?: string; useWhatsappMessage?: boolean },
): string {
  const full = buildLinkUrl(input);
  if (!isWhatsAppUrl(full)) return full;
  const { phone } = parseWhatsAppUrl(full);
  const digits = phone || input.replace(/\D/g, "");
  return buildWhatsAppUrl(digits, options?.useWhatsappMessage ? options.whatsappMessage : null);
}

export function syncWhatsAppFieldsFromUrl(raw: string): {
  pathInput: string;
  message: string;
  useMessage: boolean;
} {
  const full = buildLinkUrl(raw);
  if (!isWhatsAppUrl(full)) {
    return { pathInput: raw.replace(/^https?:\/\//i, "").split("?")[0], message: "", useMessage: false };
  }
  const { phone, message } = parseWhatsAppUrl(full);
  return {
    pathInput: phone ? `wa.me/${phone}` : whatsappPathInput(raw),
    message,
    useMessage: Boolean(message.trim()),
  };
}

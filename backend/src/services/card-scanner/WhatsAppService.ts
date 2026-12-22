import type { WhatsAppDeliveryResult } from "./types.js";

function digitsOnly(v: string): string {
  return v.replace(/\D/g, "");
}

export function buildActivationUrl(username: string, token?: string | null): string {
  const frontend = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const base = frontend.replace(/\/$/, "");
  if (token) return `${base}/login?activate=${encodeURIComponent(token)}&u=${encodeURIComponent(username)}`;
  return `${base}/login`;
}

export function buildWhatsAppMessage(input: {
  fullName: string;
  profileUrl: string;
  loginUrl: string;
  temporaryPassword?: string | null;
}): string {
  const firstName = input.fullName.split(/\s+/)[0] ?? input.fullName;
  const lines = [
    `Hello ${firstName},`,
    "",
    "Your digital profile has been created on LYNQ.",
    "",
    `Profile:\n${input.profileUrl}`,
    "",
    "You can use your account to update your profile, contact details and links.",
    "",
    `Login / Activate Account:\n${input.loginUrl}`,
  ];
  if (input.temporaryPassword) {
    lines.push("", `Temporary password: ${input.temporaryPassword}`, "Please set your password after opening the link.");
  } else {
    lines.push("", "Please set your password after opening the link.");
  }
  lines.push("", "Regards,", "LYNQ");
  return lines.join("\n");
}

export async function sendWhatsAppMessage(input: {
  phone: string;
  message: string;
}): Promise<WhatsAppDeliveryResult> {
  const phone = digitsOnly(input.phone);
  if (!phone) {
    return { status: "failed", message: input.message, error: "Invalid phone number" };
  }

  const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(input.message)}`;
  const apiUrl = process.env.WHATSAPP_API_URL;
  const apiToken = process.env.WHATSAPP_API_TOKEN;

  if (apiUrl && apiToken) {
    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone, message: input.message }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { status: "failed", message: input.message, wa_url: waUrl, provider: "api", error: err.slice(0, 200) };
      }
      return { status: "sent", message: input.message, wa_url: waUrl, provider: "api" };
    } catch (err) {
      return {
        status: "failed",
        message: input.message,
        wa_url: waUrl,
        provider: "api",
        error: (err as Error).message,
      };
    }
  }

  return { status: "pending_manual", message: input.message, wa_url: waUrl, provider: "wa.me" };
}

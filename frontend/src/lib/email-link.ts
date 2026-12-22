import { normalizeLinkUrl } from "@/lib/contact-urls";

export function extractEmailFromLink(url: string): string | null {
  const normalized = normalizeLinkUrl(url.trim());
  if (!normalized) return null;

  if (/^mailto:/i.test(normalized)) {
    const email = normalized.replace(/^mailto:/i, "").split("?")[0].trim();
    return email.includes("@") ? email : null;
  }

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return normalized;

  try {
    const u = new URL(normalized);
    if (u.hostname.replace(/^www\./, "") === "mail.google.com") {
      const to = u.searchParams.get("to");
      if (to?.includes("@")) return to;
    }
  } catch {
    // not a URL
  }

  return null;
}

function mailtoParams(url: string): { subject?: string; body?: string } {
  if (!/^mailto:/i.test(url.trim())) return {};
  try {
    const u = new URL(url.trim());
    return {
      subject: u.searchParams.get("subject") ?? undefined,
      body: u.searchParams.get("body") ?? undefined,
    };
  } catch {
    return {};
  }
}

export function gmailComposeUrl(email: string, params?: { subject?: string; body?: string }): string {
  const u = new URL("https://mail.google.com/mail/");
  u.searchParams.set("view", "cm");
  u.searchParams.set("fs", "1");
  u.searchParams.set("to", email);
  if (params?.subject) u.searchParams.set("su", params.subject);
  if (params?.body) u.searchParams.set("body", params.body);
  return u.toString();
}

export function gmailAppDeepLink(email: string, params?: { subject?: string; body?: string }): string {
  const u = new URL("googlegmail://co");
  u.searchParams.set("to", email);
  if (params?.subject) u.searchParams.set("subject", params.subject);
  if (params?.body) u.searchParams.set("body", params.body);
  return u.toString();
}

/** Public navigation target for email links — Gmail compose (opens app on mobile when installed). */
export function resolvePublicLinkUrl(url: string): string {
  const trimmed = url.trim();
  const email = extractEmailFromLink(trimmed);
  if (!email) return normalizeLinkUrl(trimmed);
  return gmailComposeUrl(email, mailtoParams(trimmed));
}

export function tryOpenGmailApp(email: string, webFallback: string, params?: { subject?: string; body?: string }): boolean {
  if (typeof navigator === "undefined") return false;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (!isMobile) return false;

  window.location.href = gmailAppDeepLink(email, params);
  window.setTimeout(() => {
    if (!document.hidden) window.location.href = webFallback;
  }, 700);
  return true;
}

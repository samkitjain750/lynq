import { SOCIAL_PLATFORMS, getSocialPlatform } from "@/lib/social-platforms";
import { finalizeLinkUrl as finalizeWhatsAppLinkUrl } from "@/lib/whatsapp-link";
import { finalizePhoneUrl, isPhoneDialInput, isPhoneUrl } from "@/lib/phone-link";
import { normalizeLinkUrl } from "@/lib/contact-urls";
import { extractEmailFromLink } from "@/lib/email-link";

export function finalizeAnyLinkUrl(
  input: string,
  options?: { whatsappMessage?: string; useWhatsappMessage?: boolean },
): string {
  const trimmed = input.trim();
  if (/^mailto:/i.test(trimmed) || /^https?:\/\/mailto:/i.test(trimmed)) {
    return normalizeLinkUrl(trimmed);
  }
  if (isPhoneUrl(trimmed) || isPhoneDialInput(trimmed)) return finalizePhoneUrl(trimmed);
  return finalizeWhatsAppLinkUrl(trimmed, options);
}

export function slugifyLinkTitle(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "").slice(0, 60) || "link";
}

export function guessLinkFromUrl(raw: string): { title: string; platformId?: string } {
  const trimmed = raw.trim();
  const normalized = normalizeLinkUrl(trimmed);
  if (/^mailto:/i.test(normalized)) {
    return { title: "Email", platformId: "email" };
  }
  if (isPhoneUrl(trimmed) || isPhoneDialInput(trimmed)) {
    return { title: "Call us", platformId: "phone" };
  }
  try {
    const u = new URL(normalized);
    if (u.hostname.replace(/^www\./, "") === "mail.google.com") {
      const to = u.searchParams.get("to");
      if (to?.includes("@")) {
        return { title: "Email", platformId: "email" };
      }
    }
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (
      host.includes("maps.google") ||
      host === "maps.app.goo.gl" ||
      host.includes("goo.gl") ||
      u.pathname.includes("/maps")
    ) {
      return { title: "Directions", platformId: "maps" };
    }
    const map: Record<string, { title: string; platformId: string }> = {
      "instagram.com": { title: "Instagram", platformId: "instagram" },
      "facebook.com": { title: "Facebook", platformId: "facebook" },
      "x.com": { title: "X", platformId: "x" },
      "twitter.com": { title: "X", platformId: "x" },
      "linkedin.com": { title: "LinkedIn", platformId: "linkedin" },
      "youtube.com": { title: "YouTube", platformId: "youtube" },
      "youtu.be": { title: "YouTube", platformId: "youtube" },
      "pinterest.com": { title: "Pinterest", platformId: "pinterest" },
      "wa.me": { title: "WhatsApp", platformId: "whatsapp" },
      "api.whatsapp.com": { title: "WhatsApp", platformId: "whatsapp" },
      "t.me": { title: "Telegram", platformId: "telegram" },
    };
    for (const [domain, meta] of Object.entries(map)) {
      if (host === domain || host.endsWith(`.${domain}`)) return meta;
    }
    const label = host.split(".")[0];
    return { title: label.charAt(0).toUpperCase() + label.slice(1) };
  } catch {
    return { title: "My link" };
  }
}

export type LinkDestination = {
  platformId?: string;
  label: string;
};

export function getLinkDestination(raw: string | null | undefined): LinkDestination | null {
  if (!raw?.trim()) return null;
  const normalized = normalizeLinkUrl(raw.trim());
  if (/^mailto:/i.test(normalized)) {
    const email = normalized.replace(/^mailto:/i, "").split("?")[0];
    return { platformId: "email", label: email.includes("@") ? email : "Email" };
  }
  const guessed = guessLinkFromUrl(normalized);
  if (guessed.platformId) {
    const name =
      guessed.platformId === "phone"
        ? "Phone"
        : getSocialPlatform(guessed.platformId)?.name ?? guessed.title;
    return { platformId: guessed.platformId, label: name };
  }
  try {
    const host = new URL(normalized).hostname.replace(/^www\./, "");
    return { label: host };
  } catch {
    return null;
  }
}

export function shouldShowLinkDestination(title: string, destination: LinkDestination): boolean {
  const t = title.trim().toLowerCase();
  const label = destination.label.trim().toLowerCase();
  if (!t || !label) return Boolean(label);
  return t !== label && !t.includes(label);
}

export type PasteRoute =
  | { kind: "social"; platformId: string; input: string }
  | { kind: "link"; url: string; title: string; platformId?: string }
  | null;

/** Route pasted URL/search to social icon vs link button. */
export function routePasteInput(raw: string): PasteRoute {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (isPhoneUrl(trimmed) || isPhoneDialInput(trimmed)) {
    return { kind: "link", url: finalizePhoneUrl(trimmed), title: "Call us", platformId: "phone" };
  }

  const finalized = finalizeAnyLinkUrl(trimmed);
  const guessed = guessLinkFromUrl(finalized);

  if (guessed.platformId && guessed.platformId !== "phone") {
    const socialPlatforms = new Set([
      "instagram", "facebook", "x", "linkedin", "youtube", "pinterest", "whatsapp", "telegram",
    ]);
    if (socialPlatforms.has(guessed.platformId)) {
      return { kind: "social", platformId: guessed.platformId, input: trimmed };
    }
  }

  try {
    new URL(finalized);
    return { kind: "link", url: finalized, title: guessed.title, platformId: guessed.platformId };
  } catch {
    if (trimmed.includes(".") || trimmed.includes("/")) {
      const url = finalizeAnyLinkUrl(trimmed);
      const g = guessLinkFromUrl(url);
      return { kind: "link", url, title: g.title, platformId: g.platformId };
    }
  }
  return null;
}

export type AddLinkQuickPick = {
  id: string;
  name: string;
  placeholder: string;
};

export const ADD_LINK_PLATFORMS: AddLinkQuickPick[] = SOCIAL_PLATFORMS.filter(
  (p) => p.id !== "whatsapp_channel",
).map((p) => ({
  id: p.id,
  name: p.name,
  placeholder: p.placeholder.replace(/^https?:\/\//, ""),
}));

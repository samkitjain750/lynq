import type { AxiosInstance } from "axios";
import type { Link, SocialLink } from "@/lib/api";
import {
  type ContactCardForm,
  contactFormToPayload,
  mergeContactWithLinksAndSocials,
  newContactId,
  type ContactCardExtras,
} from "@/lib/contact-card";
import { buildLinkUrl, buildSocialUrl } from "@/lib/contact-urls";
import { buildSocialWhatsAppUrl } from "@/lib/whatsapp-link";
import { buildPhoneUrl } from "@/lib/phone-link";
import { digitsOnly, combineInternationalNumber, splitInternationalNumber } from "@/lib/phone-number";

function normalizeUrlKey(url: string): string {
  return url.trim().toLowerCase().replace(/\/$/, "");
}

function findSocialByUrl(socials: SocialLink[], url: string) {
  const key = normalizeUrlKey(url);
  return socials.find((s) => normalizeUrlKey(s.url) === key);
}

function findLinkByUrl(links: Link[], url: string) {
  const key = normalizeUrlKey(url);
  return links.find((l) => normalizeUrlKey(l.url) === key);
}

/** Push contact card phones, emails, socials, and links into Links + Socials tables. */
export async function syncContactFormToLinksAndSocials(
  api: AxiosInstance,
  form: ContactCardForm,
  username: string,
  existingLinks: Link[],
  existingSocials: SocialLink[],
): Promise<{ links: Link[]; socials: SocialLink[] }> {
  const payload = contactFormToPayload(form, username);
  let links = [...existingLinks];
  let socials = [...existingSocials];

  async function upsertSocial(platform: string, url: string) {
    if (!url.trim()) return;
    let finalUrl = url;
    if (platform === "whatsapp") {
      finalUrl = url.includes("wa.me") ? url : buildSocialWhatsAppUrl(url, false, "");
    } else if (!url.startsWith("http") && !url.startsWith("tel:")) {
      finalUrl = buildSocialUrl(platform, url);
    }
    const samePlatform = socials.filter((s) => s.platform === platform);
    const existing =
      findSocialByUrl(socials, finalUrl) ??
      (samePlatform.length === 1 ? samePlatform[0] : undefined);
    if (existing) {
      const { data } = await api.put<SocialLink>(`/socials/${existing.id}`, { url: finalUrl, active: true });
      socials = socials.map((s) => (s.id === existing.id ? data : s));
    } else {
      const { data } = await api.post<SocialLink>("/socials", { platform, url: finalUrl });
      socials = [...socials, data];
    }
  }

  async function upsertLink(title: string, url: string) {
    if (!url.trim()) return;
    const existing = findLinkByUrl(links, url);
    if (existing) {
      const { data } = await api.put<Link>(`/links/${existing.id}`, { title, url, active: true });
      links = links.map((l) => (l.id === existing.id ? data : l));
    } else {
      const { data } = await api.post<Link>("/links", { title, url, active: true });
      links = [...links, data];
    }
  }

  for (const social of form.extras.socials.filter((s) => s.url.trim())) {
    await upsertSocial(social.platform, social.url);
  }

  const phones = form.extras.phones.filter((p) => p.value.trim());
  for (let i = 0; i < phones.length; i++) {
    const phone = phones[i]!;
    const digits = digitsOnly(phone.value);
    if (!digits) continue;
    const parsed = splitInternationalNumber(digits);
    const full = combineInternationalNumber(parsed.countryCode, parsed.national);
    const label = phone.label.toLowerCase();
    if (label.includes("whatsapp") || (i === 0 && !socials.some((s) => s.platform === "whatsapp"))) {
      await upsertSocial("whatsapp", buildSocialWhatsAppUrl(full, false, ""));
    }
    if (label.includes("call") || label.includes("mobile") || label.includes("phone")) {
      await upsertSocial("phone", buildPhoneUrl(full));
      await upsertLink(phone.label || "Call", buildPhoneUrl(full));
    }
  }

  for (const email of form.extras.emails.filter((e) => e.value.trim())) {
    const mailto = email.value.includes("@") ? `mailto:${email.value.trim()}` : email.value;
    await upsertLink(email.label || "Email", mailto);
  }

  for (const link of form.extras.links.filter((l) => l.url.trim())) {
    const url = buildLinkUrl(link.url.trim());
    const isMaps = /maps\.google|google\.com\/maps|goo\.gl\/maps/i.test(url);
    if (isMaps) {
      await upsertSocial("maps", url);
    }
    await upsertLink(link.label || "Link", url);
  }

  if (payload.contact_website) {
    await upsertLink("Website", payload.contact_website);
  }

  return { links, socials };
}

/** Merge links/socials into contact_card_data and persist on profile. */
export async function syncLinksAndSocialsToContactCard(
  api: AxiosInstance,
  profile: Parameters<typeof mergeContactWithLinksAndSocials>[0],
  links: Link[],
  socials: SocialLink[],
) {
  const merged = mergeContactWithLinksAndSocials(profile, socials, links);
  await api.put("/users/profile", {
    contact_card_data: merged,
  });
}

export function contactPrefillForPlatform(
  extras: ContactCardExtras,
  platformId: string,
): string | undefined {
  const social = extras.socials.find((s) => s.platform === platformId);
  if (social?.url) return social.url;
  if (platformId === "whatsapp") {
    const phone = extras.phones.find((p) => p.value.trim());
    if (phone) {
      const parsed = splitInternationalNumber(digitsOnly(phone.value));
      return combineInternationalNumber(parsed.countryCode, parsed.national);
    }
  }
  if (platformId === "phone") {
    const phone = extras.phones.find((p) => p.value.trim());
    if (phone) {
      const parsed = splitInternationalNumber(digitsOnly(phone.value));
      return combineInternationalNumber(parsed.countryCode, parsed.national);
    }
  }
  if (platformId === "maps") {
    const mapsLink = extras.links.find((l) => /maps/i.test(l.url) || /maps/i.test(l.label));
    if (mapsLink) return mapsLink.url;
  }
  return undefined;
}

export function contactPrefillEmail(extras: ContactCardExtras): string | undefined {
  const email = extras.emails.find((e) => e.value.trim());
  return email ? email.value.trim() : undefined;
}

export function ensurePhoneRow(extras: ContactCardExtras): ContactCardExtras {
  if (extras.phones.length > 0) return extras;
  return {
    ...extras,
    phones: [{ id: newContactId(), label: "Mobile", value: "" }],
  };
}

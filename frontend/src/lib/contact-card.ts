import type { User } from "@/lib/api";
import { buildSocialUrl, buildLinkUrl, linkInputFromUrl, paymentInputFromUrl, socialInputFromUrl, normalizeLinkUrl, type PaymentMethodId } from "@/lib/contact-urls";
import { SOCIAL_PLATFORMS, getSocialPlatform } from "@/lib/social-platforms";
import { digitsOnly, combineInternationalNumber, splitInternationalNumber } from "@/lib/phone-number";

export function newContactId() {
  return crypto.randomUUID();
}

export function phoneFromWhatsAppUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("wa.me") || u.hostname.includes("whatsapp")) {
      const digits = u.pathname.replace(/\D/g, "");
      if (digits.length >= 8) return `+${digits}`;
    }
    const text = url.match(/phone=(\d+)/i)?.[1];
    if (text) return `+${text}`;
  } catch {
    // ignore
  }
  return null;
}

export type LabeledValue = { id: string; label: string; value: string };
export type ContactAddress = {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city?: string;
  state?: string;
  postal?: string;
  country?: string;
};
export type ContactLink = { id: string; label: string; url: string };
export type ContactSocial = { id: string; label: string; platform: string; url: string };
export type ContactService = { id: string; name: string };
export type ContactPayment = { id: string; type: string; label: string; value: string };

export type ContactCardExtras = {
  phones: LabeledValue[];
  emails: LabeledValue[];
  addresses: ContactAddress[];
  links: ContactLink[];
  socials: ContactSocial[];
  services: ContactService[];
  products: ContactService[];
  payments: ContactPayment[];
  working_hours: string;
  business_highlights: string;
  bank_details: string;
};

export const CONTACT_LINK_PRESETS = [
  { label: "Website", url: "" },
  { label: "Google Business", url: "https://g.page/" },
  { label: "Google Maps", url: "https://maps.google.com/" },
  { label: "Google Drive", url: "https://drive.google.com/" },
  { label: "Brochure PDF", url: "" },
  { label: "Portfolio", url: "" },
] as const;

export type ContactCardForm = {
  display_name: string;
  contact_tagline: string;
  category: string;
  contact_company: string;
  contact_department: string;
  contact_industry: string;
  bio: string;
  date_of_birth: string;
  extras: ContactCardExtras;
};

export const EMPTY_EXTRAS: ContactCardExtras = {
  phones: [],
  emails: [],
  addresses: [],
  links: [],
  socials: [],
  services: [],
  products: [],
  payments: [],
  working_hours: "",
  business_highlights: "",
  bank_details: "",
};

export const EMPTY_CONTACT_FORM: ContactCardForm = {
  display_name: "",
  contact_tagline: "",
  category: "",
  contact_company: "",
  contact_department: "",
  contact_industry: "",
  bio: "",
  date_of_birth: "",
  extras: { ...EMPTY_EXTRAS },
};

function legacyPhones(profile: User): LabeledValue[] {
  const items: LabeledValue[] = [];
  if (profile.contact_phone) items.push({ id: newContactId(), label: "Mobile", value: profile.contact_phone });
  if (profile.contact_work_phone) items.push({ id: newContactId(), label: "Work", value: profile.contact_work_phone });
  return items;
}

function legacyEmails(profile: User): LabeledValue[] {
  const items: LabeledValue[] = [];
  const primary = profile.contact_email || profile.email;
  if (primary) items.push({ id: newContactId(), label: "Email", value: primary });
  if (profile.contact_work_email) items.push({ id: newContactId(), label: "Work", value: profile.contact_work_email });
  return items;
}

function legacyAddresses(profile: User): ContactAddress[] {
  if (!profile.contact_address_line1) {
    return [];
  }
  return [{
    id: newContactId(),
    label: "Office",
    line1: profile.contact_address_line1,
    line2: profile.contact_address_line2 ?? "",
    city: profile.contact_city ?? "",
    state: profile.contact_state ?? "",
    postal: profile.contact_postal_code ?? "",
    country: profile.contact_country ?? "",
  }];
}

function legacyLinks(profile: User): ContactLink[] {
  if (!profile.contact_website) return [];
  return [{ id: newContactId(), label: "Website", url: linkInputFromUrl(profile.contact_website) }];
}

function extrasFromStored(stored: ContactCardExtras): ContactCardExtras {
  return sanitizeContactExtras({
    phones: stored.phones,
    emails: stored.emails,
    addresses: stored.addresses,
    links: stored.links.map((l) => ({ ...l, url: linkInputFromUrl(l.url) })),
    socials: stored.socials.map((s) => ({
      ...s,
      url: socialInputFromUrl(s.platform, s.url),
    })),
    services: stored.services ?? [],
    products: stored.products ?? [],
    payments: (stored.payments ?? []).map((p) => ({
      ...p,
      value: paymentInputFromUrl(p.type as PaymentMethodId, p.value),
    })),
    working_hours: stored.working_hours ?? "",
    business_highlights: stored.business_highlights ?? "",
    bank_details: stored.bank_details ?? "",
  });
}

export function normalizePhoneForStorage(value: string): string {
  const digits = digitsOnly(value);
  if (!digits) return "";
  const { countryCode, national } = splitInternationalNumber(digits);
  if (!national) return "";
  return `+${combineInternationalNumber(countryCode, national)}`;
}

function urlKey(url: string): string {
  return url.trim().toLowerCase().replace(/\/$/, "");
}

const MAPS_URL_RE = /maps\.google|google\.com\/maps|goo\.gl\/maps|maps\.app\.goo\.gl/i;

function looksLikeEmail(value: string): boolean {
  const v = value.trim().replace(/^mailto:/i, "");
  return v.includes("@") && !/^https?:\/\//i.test(v);
}

/** Move map/location URLs wrongly saved under emails into Links. */
export function sanitizeContactExtras(extras: ContactCardExtras): ContactCardExtras {
  const emails: LabeledValue[] = [];
  const links = [...extras.links];

  for (const e of extras.emails) {
    const raw = e.value.trim();
    if (!raw) {
      emails.push(e);
      continue;
    }
    if (looksLikeEmail(raw)) {
      emails.push({ ...e, value: raw.replace(/^mailto:/i, "") });
      continue;
    }
    if (MAPS_URL_RE.test(raw) || /^https?:\/\//i.test(raw)) {
      const url = linkInputFromUrl(raw);
      if (!links.some((l) => urlKey(l.url) === urlKey(url))) {
        links.push({
          id: e.id,
          label: e.label?.trim() || (MAPS_URL_RE.test(raw) ? "Shop Location" : "Link"),
          url,
        });
      }
      continue;
    }
    emails.push(e);
  }

  return { ...extras, emails, links };
}

/** Contact extras from profile only — does not pull Links / social icons. */
export function contactExtrasFromProfile(profile: User): ContactCardExtras {
  const stored = profile.contact_card_data;
  if (stored != null) return extrasFromStored(stored);
  return {
    phones: legacyPhones(profile),
    emails: legacyEmails(profile),
    addresses: legacyAddresses(profile),
    links: legacyLinks(profile),
    socials: [],
    services: [],
    products: [],
    payments: [],
    working_hours: "",
    business_highlights: "",
    bank_details: "",
  };
}

/** Merge stored contact card data with current links & socials (manual Auto-fill only). */
export function mergeContactWithLinksAndSocials(
  profile: User,
  profileSocials: { platform: string; url: string; active?: boolean }[],
  links: { url: string; title?: string; active?: boolean }[],
): ContactCardExtras {
  const base: ContactCardExtras = contactExtrasFromProfile(profile);

  const activeSocials = profileSocials.filter((s) => s.active !== false);
  for (const s of activeSocials) {
    const built = socialInputFromUrl(s.platform, s.url);
    if (!base.socials.some((x) => x.platform === s.platform && urlKey(x.url) === urlKey(built))) {
      base.socials.push({
        id: newContactId(),
        label: getSocialPlatform(s.platform)?.name ?? s.platform,
        platform: s.platform,
        url: built,
      });
    }
  }

  const activeLinks = links.filter((l) => l.active !== false);
  for (const l of activeLinks) {
    const u = l.url.trim();
    if (!u) continue;
    if (u.toLowerCase().startsWith("mailto:")) {
      const email = u.replace(/^mailto:/i, "");
      if (!base.emails.some((e) => e.value.toLowerCase() === email.toLowerCase())) {
        base.emails.push({ id: newContactId(), label: l.title || "Email", value: email });
      }
      continue;
    }
    if (u.toLowerCase().startsWith("tel:")) {
      const phone = u.replace(/^tel:/i, "").replace(/\D/g, "");
      const formatted = phone ? normalizePhoneForStorage(phone) : "";
      if (formatted && !base.phones.some((p) => digitsOnly(p.value) === digitsOnly(formatted))) {
        base.phones.push({ id: newContactId(), label: l.title || "Phone", value: formatted });
      }
      continue;
    }
    if (/wa\.me|whatsapp/i.test(u)) {
      continue;
    }
    const inputUrl = linkInputFromUrl(u);
    if (!base.links.some((x) => urlKey(x.url) === urlKey(inputUrl))) {
      base.links.push({ id: newContactId(), label: l.title || "Link", url: inputUrl });
    }
  }

  if (base.phones.length === 0 && profile.contact_phone) {
    base.phones.push({ id: newContactId(), label: "Mobile", value: normalizePhoneForStorage(profile.contact_phone) });
  }

  return sanitizeContactExtras(base);
}

export function buildContactCardForm(profile: User): ContactCardForm {
  return {
    display_name: profile.display_name?.trim() || profile.username,
    contact_tagline: profile.contact_tagline?.trim() || "",
    category: profile.category?.trim() || "",
    contact_company: profile.contact_company?.trim() || "",
    contact_department: profile.contact_department?.trim() || "",
    contact_industry: profile.contact_industry?.trim() || "",
    bio: profile.bio?.trim() || "",
    date_of_birth: profile.date_of_birth ?? "",
    extras: contactExtrasFromProfile(profile),
  };
}

/** Manual “Auto-fill from Links” — merges Links + socials into the contact card form. */
export function buildContactCardFormFromLinks(
  profile: User,
  profileSocials: { platform: string; url: string; active?: boolean }[],
  links: { url: string; title?: string; active?: boolean }[] = [],
): ContactCardForm {
  const extras = mergeContactWithLinksAndSocials(profile, profileSocials, links);
  const wa = profileSocials.find((s) => s.platform === "whatsapp" && s.active !== false);
  if (wa && extras.phones.length === 0) {
    const fromWa = phoneFromWhatsAppUrl(wa.url);
    if (fromWa) {
      extras.phones.push({ id: newContactId(), label: "WhatsApp", value: normalizePhoneForStorage(fromWa) });
    }
  }

  return {
    display_name: profile.display_name?.trim() || profile.username,
    contact_tagline: profile.contact_tagline?.trim() || "",
    category: profile.category?.trim() || "",
    contact_company: profile.contact_company?.trim() || "",
    contact_department: profile.contact_department?.trim() || "",
    contact_industry: profile.contact_industry?.trim() || "",
    bio: profile.bio?.trim() || "",
    date_of_birth: profile.date_of_birth ?? "",
    extras,
  };
}

export function formatServicesProductsList(
  services: { name: string }[],
  products: { name: string }[],
): string {
  return [...services, ...products].map((s) => s.name.trim()).filter(Boolean).join(", ");
}

export function formatAddressBlock(addr: ContactAddress): string | null {
  const parts = [
    addr.line1,
    addr.line2,
    [addr.city, addr.state, addr.postal].filter(Boolean).join(", "),
    addr.country,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

function normalizeUrl(url: string): string {
  return normalizeLinkUrl(url);
}

function isValidUrl(url: string): boolean {
  try {
    new URL(normalizeUrl(url));
    return true;
  } catch {
    return false;
  }
}

export function contactFormToPayload(form: ContactCardForm, username: string) {
  const trim = (s: string | undefined) => s?.trim() || null;
  const firstEmail = form.extras.emails.find((e) => e.value.trim())?.value.trim() ?? null;
  const workEmail = form.extras.emails.find((e) => e.label.toLowerCase().includes("work") && e.value.trim())?.value.trim() ?? null;
  const firstAddr = form.extras.addresses[0];
  const firstLink = form.extras.links.find((l) => l.url.trim());

  const cleanExtras: ContactCardExtras = {
    phones: form.extras.phones
      .filter((p) => p.value.trim())
      .map((p) => ({ ...p, value: normalizePhoneForStorage(p.value) })),
    emails: form.extras.emails.filter((e) => e.value.trim()),
    addresses: form.extras.addresses.filter((a) => a.line1?.trim()),
    links: form.extras.links
      .filter((l) => l.label.trim() && l.url.trim() && isValidUrl(l.url))
      .map((l) => ({ ...l, url: normalizeUrl(buildLinkUrl(l.url)) })),
    socials: form.extras.socials
      .map((s) => ({ ...s, url: buildSocialUrl(s.platform, s.url) }))
      .filter((s) => s.url && isValidUrl(s.url)),
    services: form.extras.services.filter((s) => s.name.trim()),
    products: form.extras.products.filter((s) => s.name.trim()),
    payments: form.extras.payments.filter((p) => p.value.trim()),
    working_hours: trim(form.extras.working_hours) ?? "",
    business_highlights: trim(form.extras.business_highlights) ?? "",
    bank_details: trim(form.extras.bank_details) ?? "",
  };

  const firstPhone = cleanExtras.phones[0]?.value ?? null;
  const workPhone = cleanExtras.phones.find((p) => p.label.toLowerCase().includes("work"))?.value ?? null;

  const website = firstLink?.url ? normalizeUrl(firstLink.url) : null;

  return {
    display_name: form.display_name.trim() || username,
    contact_tagline: trim(form.contact_tagline),
    category: trim(form.category),
    contact_company: trim(form.contact_company),
    contact_department: trim(form.contact_department),
    contact_industry: trim(form.contact_industry),
    bio: trim(form.bio),
    contact_phone: firstPhone,
    contact_work_phone: workPhone,
    contact_email: firstEmail,
    contact_work_email: workEmail,
    contact_website: website,
    contact_address_line1: trim(firstAddr?.line1),
    contact_address_line2: trim(firstAddr?.line2),
    contact_city: trim(firstAddr?.city),
    contact_state: trim(firstAddr?.state),
    contact_postal_code: trim(firstAddr?.postal),
    contact_country: trim(firstAddr?.country),
    contact_card_data: cleanExtras,
    date_of_birth: form.date_of_birth.trim() || null,
  };
}

export const SOCIAL_PLATFORM_OPTIONS = SOCIAL_PLATFORMS.map((p) => ({ id: p.id, name: p.name }));

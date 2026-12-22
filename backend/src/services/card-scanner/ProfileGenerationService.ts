import crypto from "crypto";
import bcrypt from "bcrypt";
import * as users from "../../db/users.js";
import * as themes from "../../db/themes.js";
import * as links from "../../db/links.js";
import * as socials from "../../db/socials.js";
import * as profileSections from "../../db/profile-sections.js";
import { newId } from "../../lib/db.js";
import type { ExtractedContactData } from "./types.js";
import { generateBio } from "./CardExtractionService.js";
import { selectThemeForCardScanner } from "./theme-from-card.js";
import { generateUniqueUsername, slugifyUsername } from "./slug.js";
import { generateTemporaryPassword } from "../../lib/temp-password.js";
import { EMPTY_CONTACT_CARD_DATA, type ContactCardData, type ContactSocial } from "../../lib/contact-card-data.js";
import {
  ensurePartnerForCardScannerOperator,
  ensurePartnerLinkForScannedCard,
} from "./card-scanner-partner-link.js";
import { normalizeSocialUrl, socialPlatformId } from "./normalize-social-url.js";
import {
  cardScannerSectionKeys,
  cardScannerSectionKeysMatch,
  fullAddressMapsQuery,
  hasFullAddress,
} from "./card-scanner-sections.js";

function digitsOnly(v: string): string {
  return v.replace(/\D/g, "");
}

function withIndiaCountryCode(digits: string): string {
  if (!digits) return "";
  if (digits.startsWith("91") && digits.length >= 12) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function phoneUrl(phone: string): string {
  const d = withIndiaCountryCode(digitsOnly(phone));
  return d ? `tel:+${d}` : "";
}

function whatsappUrl(phone: string): string {
  const d = withIndiaCountryCode(digitsOnly(phone));
  return d ? `https://wa.me/${d}` : "";
}

function normalizeWebsite(url: string): string {
  const t = url.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t.replace(/^\/\//, "")}`;
}

function slugifyLink(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "").slice(0, 60) || "link";
}

function buildContactCardData(data: ExtractedContactData): ContactCardData {
  const phones = [];
  if (data.mobile?.trim()) phones.push({ id: newId(), label: "Mobile", value: data.mobile.trim() });
  if (data.office_phone?.trim()) phones.push({ id: newId(), label: "Office", value: data.office_phone.trim() });

  for (const contact of data.additional_contacts ?? []) {
    const name = contact.full_name?.trim();
    if (contact.mobile?.trim()) {
      const label = name ? `${name} — Mobile` : "Mobile";
      const digits = digitsOnly(contact.mobile);
      if (!phones.some((p) => digitsOnly(p.value) === digits)) {
        phones.push({ id: newId(), label, value: contact.mobile.trim() });
      }
    }
    if (contact.office_phone?.trim()) {
      const label = name ? `${name} — Office` : "Office";
      const digits = digitsOnly(contact.office_phone);
      if (!phones.some((p) => digitsOnly(p.value) === digits)) {
        phones.push({ id: newId(), label, value: contact.office_phone.trim() });
      }
    }
  }

  if (data.whatsapp?.trim() && !phones.some((p) => digitsOnly(p.value) === digitsOnly(data.whatsapp!))) {
    phones.push({ id: newId(), label: "WhatsApp", value: data.whatsapp.trim() });
  }

  const emails = [];
  if (data.email?.trim()) emails.push({ id: newId(), label: "Email", value: data.email.trim() });
  if (data.secondary_email?.trim()) emails.push({ id: newId(), label: "Work", value: data.secondary_email.trim() });

  const addresses = [];
  if (hasFullAddress(data)) {
    addresses.push({
      id: newId(),
      label: "Office",
      line1: data.address?.trim() ?? "",
      line2: "",
      city: data.city?.trim() ?? "",
      state: data.state?.trim() ?? "",
      postal: data.postal_code?.trim() ?? "",
      country: data.country?.trim() ?? "",
    });
  }

  const socialList: ContactSocial[] = [];
  const addSocial = (platform: string, url: string | null | undefined) => {
    if (!url?.trim()) return;
    socialList.push({
      id: newId(),
      label: platform,
      platform: socialPlatformId(platform),
      url: normalizeSocialUrl(platform, url),
    });
  };
  addSocial("linkedin", data.linkedin);
  addSocial("instagram", data.instagram);
  addSocial("facebook", data.facebook);
  addSocial("twitter", data.twitter);
  addSocial("youtube", data.youtube);

  const linkList = [];
  if (data.website?.trim()) {
    linkList.push({ id: newId(), label: "Website", url: normalizeWebsite(data.website) });
  }

  const services = (data.services ?? []).map((name) => ({ id: newId(), name }));

  return {
    ...EMPTY_CONTACT_CARD_DATA,
    phones,
    emails,
    addresses,
    links: linkList,
    socials: socialList,
    services,
  };
}

async function setupCardScannerLinksAndSocials(
  userId: string,
  extracted: ExtractedContactData,
  _loginEmail: string,
) {
  await links.deleteLinksForUser(userId);
  await socials.deleteSocialsForUser(userId);

  let position = 0;
  let socPos = 0;

  async function addLink(title: string, url: string) {
    if (!url.trim()) return;
    await links.createLink({
      userId,
      title,
      url,
      thumbnail: null,
      slug: slugifyLink(title),
      description: null,
      active: true,
      featured: false,
      position: position++,
      scheduledAt: null,
      scheduledEndAt: null,
    });
  }

  async function addSocial(platform: string, url: string) {
    if (!url.trim()) return;
    await socials.createSocial(userId, socialPlatformId(platform), url, socPos++);
  }

  const mobile = extracted.mobile?.trim();
  const officePhone = extracted.office_phone?.trim();
  const phoneForCall = mobile || officePhone;
  if (phoneForCall) {
    const tel = phoneUrl(phoneForCall);
    if (tel) await addSocial("phone", tel);
  }

  if (extracted.whatsapp?.trim()) {
    const wa = whatsappUrl(extracted.whatsapp);
    if (wa) await addSocial("whatsapp", wa);
  } else if (extracted.mobile?.trim()) {
    const wa = whatsappUrl(extracted.mobile);
    if (wa) await addSocial("whatsapp", wa);
  }

  const cardEmail = extracted.email?.trim() || extracted.secondary_email?.trim();
  if (cardEmail) await addLink("Email", `mailto:${cardEmail}`);
  if (extracted.website?.trim()) await addLink("Website", normalizeWebsite(extracted.website));

  const mapsQuery = fullAddressMapsQuery(extracted);
  if (mapsQuery) {
    await addLink(
      "Directions",
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`,
    );
  }

  if (extracted.linkedin?.trim()) await addSocial("linkedin", normalizeSocialUrl("linkedin", extracted.linkedin));
  if (extracted.instagram?.trim()) await addSocial("instagram", normalizeSocialUrl("instagram", extracted.instagram));
  if (extracted.facebook?.trim()) await addSocial("facebook", normalizeSocialUrl("facebook", extracted.facebook));
  if (extracted.youtube?.trim()) await addSocial("youtube", normalizeSocialUrl("youtube", extracted.youtube));
  if (extracted.twitter?.trim()) await addSocial("twitter", normalizeSocialUrl("twitter", extracted.twitter));
}

export const CARD_SCANNER_TEMPLATE_ID = "card-scanner";

export {
  ensurePartnerForCardScannerOperator,
  syncCardScannerProfilesToPartner,
  ensurePartnerLinkForScannedCard,
} from "./card-scanner-partner-link.js";

export async function ensureCardScannerProfileLayout(userId: string): Promise<boolean> {
  const cardDb = await import("../../db/card-scanner/index.js");
  const card = await cardDb.findScannedCardByGeneratedUserId(userId);
  if (!card?.generated_user_id) return false;

  if (card.operator_user_id) {
    await ensurePartnerLinkForScannedCard(card.operator_user_id, card.generated_user_id);
  }

  const theme = await themes.findThemeByUser(userId);
  const sectionRows = await profileSections.listSectionsByUser(userId);
  const wrongTemplate = theme?.template_id !== CARD_SCANNER_TEMPLATE_ID;

  const contact = await cardDb.findExtractedContact(card.id);
  if (!contact) return false;

  const user = await users.findUserById(userId);
  const { normalizeExtractedPayload } = await import("./normalize-extracted.js");
  const extracted = normalizeExtractedPayload(contact.data_json) as ExtractedContactData;
  const loginEmail = user?.email ?? extracted.email ?? "";
  const expectedKeys = cardScannerSectionKeys(extracted);
  const currentKeys = sectionRows.map((s) => s.section_type);
  const keysMismatch = !cardScannerSectionKeysMatch(currentKeys, expectedKeys);
  const expectedTheme = selectThemeForCardScanner(contact.design_json ?? null);
  const themeNeedsFix =
    !theme ||
    theme.text_color !== expectedTheme.text_color ||
    theme.background_color !== expectedTheme.background_color ||
    theme.button_color !== expectedTheme.button_color;

  if (!wrongTemplate && !keysMismatch && !themeNeedsFix) return false;

  await repairCardScannerProfile(userId, extracted, contact.design_json ?? null, loginEmail);
  return true;
}

export async function repairCardScannerProfile(
  userId: string,
  extracted: ExtractedContactData,
  design: import("./types.js").CardDesignAnalysis | null,
  loginEmail: string,
) {
  const themeFields = selectThemeForCardScanner(design);
  await themes.upsertTheme(userId, {
    ...themeFields,
    show_contact_card: true,
  });
  await profileSections.seedSectionsForKeys(userId, cardScannerSectionKeys(extracted));
  await setupCardScannerLinksAndSocials(userId, extracted, loginEmail);
}

export async function createProfileFromCard(data: {
  extracted: ExtractedContactData;
  design: import("./types.js").CardDesignAnalysis | null;
  avatarUrl: string | null;
  operatorUserId: string;
  useExistingUserId?: string | null;
  emailOverride?: string | null;
  usernameOverride?: string | null;
}) {
  const fullName = data.extracted.full_name?.trim() || "New Contact";
  const username = data.usernameOverride?.trim()
    ? slugifyUsername(data.usernameOverride)
    : await generateUniqueUsername(fullName);
  if (!data.emailOverride?.trim()) {
    throw new Error("Email is required to create a profile");
  }
  const email = data.emailOverride.trim();
  const bio = generateBio(data.extracted);

  let userId = data.useExistingUserId ?? null;
  let temporaryPassword: string | null = null;
  let activationToken: string | null = null;

  const operatorPartner = await ensurePartnerForCardScannerOperator(data.operatorUserId);

  if (!userId) {
    temporaryPassword = generateTemporaryPassword();
    const hash = await bcrypt.hash(temporaryPassword, 12);
    activationToken = crypto.randomBytes(32).toString("hex");
    const user = await users.createUser({
      username,
      email,
      password: hash,
      displayName: fullName,
      contactEmail: email,
      mustChangePassword: true,
      createdByPartnerId: operatorPartner?.id ?? undefined,
    });
    userId = user.id;
  }

  if (!userId) throw new Error("Failed to create user");
  const uid = userId;

  if (operatorPartner) {
    await ensurePartnerLinkForScannedCard(data.operatorUserId, uid);
  }

  const targetUser = await users.findUserById(uid);
  const finalUsername = targetUser?.username ?? username;

  if (!data.useExistingUserId) {
    await users.updateUser(uid, {
      bio,
      avatar_url: data.avatarUrl,
      contact_phone: data.extracted.mobile ?? null,
      contact_work_phone: data.extracted.office_phone ?? null,
      contact_work_email: data.extracted.secondary_email ?? null,
      contact_company: data.extracted.company_name ?? null,
      contact_website: data.extracted.website ? normalizeWebsite(data.extracted.website) : null,
      contact_tagline: data.extracted.tagline ?? null,
      contact_department: data.extracted.department ?? null,
      contact_industry: data.extracted.industry ?? null,
      contact_address_line1: data.extracted.address ?? null,
      contact_city: data.extracted.city ?? null,
      contact_state: data.extracted.state ?? null,
      contact_postal_code: data.extracted.postal_code ?? null,
      contact_country: data.extracted.country ?? null,
      contact_card_data: buildContactCardData(data.extracted),
    });
  } else {
    await users.updateUser(uid, {
      display_name: fullName,
      bio,
      avatar_url: data.avatarUrl,
      contact_email: email,
      contact_phone: data.extracted.mobile ?? null,
      contact_work_phone: data.extracted.office_phone ?? null,
      contact_work_email: data.extracted.secondary_email ?? null,
      contact_company: data.extracted.company_name ?? null,
      contact_website: data.extracted.website ? normalizeWebsite(data.extracted.website) : null,
      contact_tagline: data.extracted.tagline ?? null,
      contact_department: data.extracted.department ?? null,
      contact_industry: data.extracted.industry ?? null,
      contact_address_line1: data.extracted.address ?? null,
      contact_city: data.extracted.city ?? null,
      contact_state: data.extracted.state ?? null,
      contact_postal_code: data.extracted.postal_code ?? null,
      contact_country: data.extracted.country ?? null,
      contact_card_data: buildContactCardData(data.extracted),
    });
  }

  const themeFields = selectThemeForCardScanner(data.design);
  await themes.upsertTheme(uid, {
    ...themeFields,
    show_contact_card: true,
  });
  await profileSections.seedSectionsForKeys(uid, cardScannerSectionKeys(data.extracted));
  await setupCardScannerLinksAndSocials(uid, data.extracted, email);

  const frontend = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const profileUrl = `${frontend.replace(/\/$/, "")}/${finalUsername}`;

  return {
    userId: uid,
    username: finalUsername,
    email,
    profileUrl,
    temporaryPassword,
    activationToken,
  };
}

export async function regenerateCredentials(userId: string) {
  const temporaryPassword = generateTemporaryPassword();
  const hash = await bcrypt.hash(temporaryPassword, 12);
  const activationToken = crypto.randomBytes(32).toString("hex");
  await users.updateUser(userId, {
    password: hash,
    must_change_password: true,
    password_changed_at: null,
  });
  return { temporaryPassword, activationToken };
}

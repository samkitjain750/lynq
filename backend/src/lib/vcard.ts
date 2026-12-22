import fs from "fs";
import path from "path";
import { BRAND } from "./brand.js";
import { normalizeMediaUrl } from "./media.js";
import {
  type ContactAddress,
  type ContactLink,
  type ContactSocial,
  type LabeledValue,
  emailType,
  parseContactCardData,
  telType,
} from "./contact-card-data.js";

function escapeVcard(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function splitName(displayName: string): { family: string; given: string } {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { family: "", given: "" };
  if (parts.length === 1) return { family: parts[0], given: "" };
  return { family: parts[parts.length - 1], given: parts.slice(0, -1).join(" ") };
}

function foldVcardLine(line: string): string {
  const max = 75;
  if (line.length <= max) return line;
  const chunks: string[] = [];
  let rest = line;
  chunks.push(rest.slice(0, max));
  rest = rest.slice(max);
  while (rest.length > 0) {
    chunks.push(` ${rest.slice(0, max - 1)}`);
    rest = rest.slice(max - 1);
  }
  return chunks.join("\r\n");
}

export type LabeledUrl = { label: string; url: string };

export type VcardInput = {
  displayName: string;
  username: string;
  phones: LabeledValue[];
  emails: LabeledValue[];
  addresses: ContactAddress[];
  labeledUrls: LabeledUrl[];
  bio?: string | null;
  tagline?: string | null;
  category?: string | null;
  company?: string | null;
  department?: string | null;
  industry?: string | null;
  services?: string[];
  workingHours?: string | null;
  businessHighlights?: string | null;
  bankDetails?: string | null;
  photoBase64?: string | null;
  photoMime?: string | null;
  dateOfBirth?: string | null;
};

/** Apple / iOS compatible grouped fields with custom display labels */
class VcardWriter {
  private lines: string[] = [];
  private itemIndex = 1;

  constructor() {
    this.lines.push("BEGIN:VCARD", "VERSION:3.0", `PRODID:-//${BRAND.name}//Contact Card//EN`);
  }

  addLabeledField(field: "TEL" | "EMAIL" | "URL", value: string, label: string, extraType?: string) {
    const prefix = `item${this.itemIndex}`;
    const typeSuffix = extraType ? `;TYPE=${extraType}` : "";
    this.lines.push(`${prefix}.${field}${typeSuffix}:${escapeVcard(value)}`);
    this.lines.push(`${prefix}.X-ABLabel:${escapeVcard(label)}`);
    this.itemIndex += 1;
  }

  /** Labeled text fields (tagline, job title, company, etc.) for contact apps that read X-ABLabel */
  addLabeledText(field: "TITLE" | "ORG" | "ROLE" | "NOTE", value: string, label: string) {
    const prefix = `item${this.itemIndex}`;
    this.lines.push(`${prefix}.${field}:${escapeVcard(value)}`);
    this.lines.push(`${prefix}.X-ABLabel:${escapeVcard(label)}`);
    this.itemIndex += 1;
  }

  addAddress(addr: ContactAddress) {
    const adrType = addr.label.toLowerCase().includes("home") ? "HOME" : "WORK";
    const line1 = addr.line1?.trim() ?? "";
    const line2 = addr.line2?.trim() ?? "";
    const city = addr.city?.trim() ?? "";
    const state = addr.state?.trim() ?? "";
    const postal = addr.postal?.trim() ?? "";
    const country = addr.country?.trim() ?? "";
    if (!line1 && !city && !country) return;

    const adrValue = `;${escapeVcard(line2)};${escapeVcard(line1)};${escapeVcard(city)};${escapeVcard(state)};${escapeVcard(postal)};${escapeVcard(country)}`;

    const prefix = `item${this.itemIndex}`;
    this.lines.push(`${prefix}.ADR;TYPE=${adrType}:${adrValue}`);
    this.lines.push(`${prefix}.X-ABLabel:${escapeVcard(addr.label.trim() || "Address")}`);
    this.itemIndex += 1;
  }

  addPhone(value: string, label: string, pref: boolean) {
    const type = telType(label);
    const types = pref ? `pref,${type}` : type;
    this.addLabeledField("TEL", value, label, types);
  }

  addEmail(value: string, label: string, pref: boolean) {
    const type = emailType(label);
    const types = pref ? `pref,${type}` : type;
    this.addLabeledField("EMAIL", value, label, types);
  }

  addUrl(url: string, label: string) {
    this.addLabeledField("URL", url, label);
  }

  addLine(line: string) {
    this.lines.push(line);
  }

  finish(): string {
    this.lines.push("END:VCARD");
    return `${this.lines.join("\r\n")}\r\n`;
  }
}

function buildRootNote(input: VcardInput): string | null {
  const lines: string[] = [];
  if (input.tagline?.trim()) lines.push(`Tagline: ${input.tagline.trim()}`);
  if (input.category?.trim()) lines.push(`Job title: ${input.category.trim()}`);
  if (input.company?.trim()) lines.push(`Company: ${input.company.trim()}`);
  if (input.department?.trim()) lines.push(`Department: ${input.department.trim()}`);
  if (input.industry?.trim()) lines.push(`Industry: ${input.industry.trim()}`);
  if (input.services?.length) lines.push(`Services & products: ${input.services.join(", ")}`);
  if (input.workingHours?.trim()) lines.push(`Hours: ${input.workingHours.trim()}`);
  if (input.businessHighlights?.trim()) lines.push(input.businessHighlights.trim());
  if (input.bankDetails?.trim()) lines.push(`Bank: ${input.bankDetails.trim()}`);
  if (input.bio?.trim()) lines.push(input.bio.trim());
  return lines.length > 0 ? lines.join("\n") : null;
}

export function buildVcard(input: VcardInput): string {
  const name = input.displayName.trim() || input.username;
  const { family, given } = splitName(name);
  const w = new VcardWriter();

  w.addLine(`FN:${escapeVcard(name)}`);
  w.addLine(`N:${escapeVcard(family)};${escapeVcard(given)};;;`);
  w.addLine(`NICKNAME:${escapeVcard(input.username)}`);

  const orgParts = [input.company, input.department].filter(Boolean) as string[];
  if (orgParts.length > 0) w.addLine(`ORG:${orgParts.map(escapeVcard).join(";")}`);
  if (input.category) w.addLine(`TITLE:${escapeVcard(input.category)}`);
  if (input.dateOfBirth) w.addLine(`BDAY:${input.dateOfBirth.replace(/-/g, "")}`);
  if (input.industry?.trim()) w.addLine(`CATEGORIES:${escapeVcard(input.industry.trim())}`);

  const rootNote = buildRootNote(input);
  if (rootNote) w.addLine(`NOTE:${escapeVcard(rootNote)}`);

  // Apple Contacts custom labels (grouped fields)
  if (input.tagline?.trim()) w.addLabeledText("NOTE", input.tagline.trim(), "Tagline");
  if (input.category?.trim()) w.addLabeledText("TITLE", input.category.trim(), "Job title");
  if (input.company?.trim()) w.addLabeledText("ORG", input.company.trim(), "Company");
  if (input.department?.trim()) w.addLabeledText("ROLE", input.department.trim(), "Department");
  if (input.industry?.trim()) w.addLabeledText("NOTE", input.industry.trim(), "Industry");
  if (input.services?.length) w.addLabeledText("NOTE", input.services.join(", "), "Services & products");
  if (input.bio?.trim()) w.addLabeledText("NOTE", input.bio.trim(), "About");

  const seenPhones = new Set<string>();
  for (const [i, p] of input.phones.entries()) {
    const val = p.value.trim();
    if (!val || seenPhones.has(val)) continue;
    seenPhones.add(val);
    const label = p.label.trim() || (i === 0 ? "Mobile" : "Phone");
    w.addPhone(val, label, i === 0);
  }

  const seenEmails = new Set<string>();
  for (const [i, e] of input.emails.entries()) {
    const val = e.value.trim();
    if (!val || seenEmails.has(val)) continue;
    seenEmails.add(val);
    const label = e.label.trim() || (i === 0 ? "Email" : "Email");
    w.addEmail(val, label, i === 0);
  }

  for (const addr of input.addresses) {
    w.addAddress(addr);
  }

  const seenUrls = new Set<string>();
  for (const link of input.labeledUrls) {
    const url = link.url.trim();
    const label = link.label.trim() || "Website";
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    w.addUrl(url, label);
  }

  if (input.photoBase64 && input.photoMime) {
    const type = input.photoMime.replace("image/", "").toUpperCase();
    w.addLine(foldVcardLine(`PHOTO;ENCODING=b;TYPE=${type}:${input.photoBase64}`));
  }

  return w.finish();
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

export function loadLocalPhotoBase64(avatarUrl: string | null | undefined): { b64: string; mime: string } | null {
  const normalized = normalizeMediaUrl(avatarUrl ?? undefined);
  if (!normalized?.startsWith("/uploads/")) return null;
  const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";
  const filePath = path.join(uploadDir, normalized.replace(/^\/uploads\//, ""));
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return { b64: buf.toString("base64"), mime };
}

function buildPaymentUrl(type: string, input: string): string {
  const v = input.trim();
  if (!v) return "";
  const digits = v.replace(/\D/g, "");
  const indiaMobile = digits.length === 10 ? `91${digits}` : digits.startsWith("91") ? digits : digits;
  switch (type) {
    case "upi":
      return `upi://pay?pa=${encodeURIComponent(v)}`;
    case "gpay":
      return v.includes("@") ? `upi://pay?pa=${encodeURIComponent(v)}` : `upi://pay?pa=${encodeURIComponent(`${indiaMobile}@paytm`)}`;
    case "paytm":
      return indiaMobile ? `paytmmp://cash_wallet?featuretype=money_transfer&recipient=${indiaMobile}` : "";
    case "phonepe":
      return v.includes("@") ? `phonepe://pay?pa=${encodeURIComponent(v)}` : `upi://pay?pa=${encodeURIComponent(`${indiaMobile}@ybl`)}`;
    default:
      return v;
  }
}

function buildLabeledUrls(
  data: {
    links: ContactLink[];
    socials: ContactSocial[];
    payments?: { label: string; type: string; value: string }[];
  },
  profileUrl: string,
  profileSocialUrls: string[],
): LabeledUrl[] {
  const out: LabeledUrl[] = [];
  const seen = new Set<string>();

  const push = (label: string, url: string) => {
    const u = url.trim();
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push({ label: label.trim() || "Link", url: u });
  };

  for (const link of data.links) push(link.label, link.url);
  for (const social of data.socials) push(social.label, social.url);
  for (const payment of data.payments ?? []) {
    const url = buildPaymentUrl(payment.type, payment.value);
    if (url) push(payment.label || "Payment", url);
  }

  // Profile socials not already on the card
  for (const url of profileSocialUrls) {
    if (seen.has(url)) continue;
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      if (host.includes("instagram")) push("Instagram", url);
      else if (host.includes("linkedin")) push("LinkedIn", url);
      else if (host.includes("wa.me") || host.includes("whatsapp")) push("WhatsApp", url);
      else if (host.includes("facebook")) push("Facebook", url);
      else if (host.includes("x.com") || host.includes("twitter")) push("X", url);
      else push(host, url);
    } catch {
      push("Social", url);
    }
  }

  push(`${BRAND.name} Profile`, profileUrl);
  return out;
}

export function vcardFromUser(
  user: {
    username: string;
    display_name: string | null;
    email: string;
    contact_email: string | null;
    contact_work_email?: string | null;
    contact_phone: string | null;
    contact_work_phone?: string | null;
    contact_company: string | null;
    contact_website?: string | null;
    contact_tagline?: string | null;
    contact_department?: string | null;
    contact_industry?: string | null;
    contact_address_line1?: string | null;
    contact_address_line2?: string | null;
    contact_city?: string | null;
    contact_state?: string | null;
    contact_postal_code?: string | null;
    contact_country?: string | null;
    contact_card_data?: unknown;
    date_of_birth?: Date | string | null;
    category: string | null;
    bio: string | null;
    avatar_url: string | null;
  },
  profileUrl: string,
  profileSocialUrls: string[] = [],
  phoneFallback?: string | null,
) {
  const data = parseContactCardData(user.contact_card_data);
  const photo = loadLocalPhotoBase64(user.avatar_url);

  const phones = data.phones.length
    ? data.phones
    : [
        user.contact_phone && { id: "1", label: "Mobile", value: user.contact_phone },
        user.contact_work_phone && { id: "2", label: "Work", value: user.contact_work_phone },
        !user.contact_phone && phoneFallback && { id: "3", label: "WhatsApp", value: phoneFallback },
      ].filter(Boolean) as LabeledValue[];

  const emails = data.emails.length
    ? data.emails
    : [
        (user.contact_email || user.email) && { id: "1", label: "Email", value: user.contact_email || user.email },
        user.contact_work_email && { id: "2", label: "Work Email", value: user.contact_work_email },
      ].filter(Boolean) as LabeledValue[];

  const addresses = data.addresses.length
    ? data.addresses
    : user.contact_address_line1
      ? [{
          id: "1",
          label: "Office",
          line1: user.contact_address_line1,
          line2: user.contact_address_line2 ?? "",
          city: user.contact_city ?? "",
          state: user.contact_state ?? "",
          postal: user.contact_postal_code ?? "",
          country: user.contact_country ?? "",
        }]
      : [];

  const labeledUrls = buildLabeledUrls(data, profileUrl, profileSocialUrls);

  // Legacy website field as labeled link if not already included
  if (user.contact_website && !labeledUrls.some((l) => l.url === user.contact_website)) {
    labeledUrls.unshift({ label: "Website", url: user.contact_website });
  }

  return buildVcard({
    displayName: user.display_name || user.username,
    username: user.username,
    phones,
    emails,
    addresses,
    labeledUrls,
    bio: user.bio,
    tagline: user.contact_tagline,
    category: user.category,
    company: user.contact_company,
    department: user.contact_department,
    industry: user.contact_industry,
    services: [
      ...(data.services ?? []).map((s) => s.name.trim()).filter(Boolean),
      ...(data.products ?? []).map((s) => s.name.trim()).filter(Boolean),
    ],
    workingHours: data.working_hours,
    businessHighlights: data.business_highlights,
    bankDetails: data.bank_details,
    photoBase64: photo?.b64 ?? null,
    photoMime: photo?.mime ?? null,
    dateOfBirth: user.date_of_birth
      ? new Date(user.date_of_birth).toISOString().slice(0, 10)
      : null,
  });
}

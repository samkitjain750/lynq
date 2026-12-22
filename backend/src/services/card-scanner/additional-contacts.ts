import type { AdditionalContact } from "./types.js";

function toNullableString(value: unknown): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function parseContactItem(item: Record<string, unknown>): AdditionalContact | null {
  const contact: AdditionalContact = {
    full_name: toNullableString(item.full_name),
    designation: toNullableString(item.designation),
    mobile: toNullableString(item.mobile),
    office_phone: toNullableString(item.office_phone),
    whatsapp: toNullableString(item.whatsapp),
    email: toNullableString(item.email),
  };
  if (!contact.full_name && !contact.mobile && !contact.office_phone && !contact.email) {
    return null;
  }
  return contact;
}

function parseContactItems(items: unknown[]): AdditionalContact[] {
  const contacts: AdditionalContact[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const parsed = parseContactItem(item as Record<string, unknown>);
    if (parsed) contacts.push(parsed);
  }
  return contacts;
}

/** Normalize vision/OCR payloads — array, single object, or null. */
export function coerceAdditionalContacts(value: unknown): AdditionalContact[] | null {
  if (value == null) return null;

  if (Array.isArray(value)) {
    const contacts = parseContactItems(value);
    return contacts.length > 0 ? contacts : null;
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("full_name" in obj || "mobile" in obj || "office_phone" in obj || "email" in obj) {
      const one = parseContactItem(obj);
      return one ? [one] : null;
    }
    const nested = Object.values(obj).filter((v) => v && typeof v === "object");
    if (nested.length > 0) {
      const contacts = parseContactItems(nested);
      return contacts.length > 0 ? contacts : null;
    }
  }

  return null;
}

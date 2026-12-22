import type { AdditionalContact, ExtractedContactData } from "./types.js";
import { reconcileExtractedPhones } from "./phone-normalize.js";
import { coerceAdditionalContacts } from "./additional-contacts.js";

const STRING_FIELDS: (keyof ExtractedContactData)[] = [
  "first_name",
  "middle_name",
  "last_name",
  "full_name",
  "designation",
  "department",
  "company_name",
  "company_description",
  "industry",
  "mobile",
  "office_phone",
  "whatsapp",
  "email",
  "secondary_email",
  "website",
  "instagram",
  "facebook",
  "linkedin",
  "twitter",
  "youtube",
  "address",
  "city",
  "state",
  "country",
  "postal_code",
  "tagline",
  "additional_text",
  "bio",
];

function toNullableString(value: unknown): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function parseAdditionalContacts(value: unknown): AdditionalContact[] | null {
  return coerceAdditionalContacts(value);
}

function toServices(value: unknown): string[] | null {
  if (value == null || value === "") return null;
  if (Array.isArray(value)) {
    const items = value.map((item) => String(item).trim()).filter(Boolean);
    return items.length > 0 ? items : null;
  }
  const text = String(value).trim();
  if (!text) return null;
  return text.split(/[,;|]/).map((part) => part.trim()).filter(Boolean);
}

/** Coerce OCR/vision payloads into stable string shapes before validation or storage. */
export function normalizeExtractedPayload(body: unknown): Partial<ExtractedContactData> {
  if (!body || typeof body !== "object") return {};
  const input = body as Record<string, unknown>;
  const out: Partial<ExtractedContactData> = {};

  for (const key of STRING_FIELDS) {
    if (key in input) {
      (out as Record<string, unknown>)[key] = toNullableString(input[key]);
    }
  }

  if ("services" in input) {
    out.services = toServices(input.services);
  }

  if ("additional_contacts" in input) {
    out.additional_contacts = parseAdditionalContacts(input.additional_contacts);
  }

  return out;
}

export function normalizeExtractedData(data: ExtractedContactData): ExtractedContactData {
  const partial = normalizeExtractedPayload(data);
  const merged = { ...data, ...partial } as ExtractedContactData;
  merged.additional_contacts = coerceAdditionalContacts(merged.additional_contacts);
  return reconcileExtractedPhones(merged);
}

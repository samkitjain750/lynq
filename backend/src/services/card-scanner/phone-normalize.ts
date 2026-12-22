import type { AdditionalContact, ExtractedContactData } from "./types.js";
import { coerceAdditionalContacts } from "./additional-contacts.js";

export function digitsOnly(v: string): string {
  return v.replace(/\D/g, "");
}

/** Strip common phone labels and normalize spacing. */
export function normalizePhoneDisplay(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  let text = raw.trim();
  text = text.replace(
    /^(M\.?|Mob\.?|Mobile|Cell|Ph\.?|Tel\.?|Phone|O\.?|Office|F\.?|Fax|WA\.?|WhatsApp|W\.?)\s*[:\-]?\s*/gi,
    "",
  );
  const match = text.match(/\+?\d[\d\s\-().]{6,}\d/);
  if (match) return match[0].replace(/\s+/g, " ").trim();
  return text.length >= 8 ? text : null;
}

function normalizeContact(contact: AdditionalContact): AdditionalContact | null {
  const full_name = contact.full_name?.trim() || null;
  const mobile = normalizePhoneDisplay(contact.mobile);
  const office_phone = normalizePhoneDisplay(contact.office_phone);
  let whatsapp = normalizePhoneDisplay(contact.whatsapp);
  const email = contact.email?.trim() || null;
  const designation = contact.designation?.trim() || null;

  if (whatsapp && mobile && digitsOnly(whatsapp) === digitsOnly(mobile)) {
    whatsapp = null;
  }

  if (!full_name && !mobile && !office_phone && !email) return null;

  return { full_name, designation, mobile, office_phone, whatsapp, email };
}

function summarizeAdditionalContacts(contacts: AdditionalContact[]): string {
  return contacts
    .map((c) => {
      const parts = [c.full_name, c.designation, c.mobile, c.office_phone, c.email].filter(Boolean);
      return parts.join(" · ");
    })
    .filter(Boolean)
    .join("\n");
}

/** Fix common vision mistakes: mobile vs WhatsApp, duplicates, label cleanup. */
export function reconcileExtractedPhones(data: ExtractedContactData): ExtractedContactData {
  const out: ExtractedContactData = { ...data };

  out.mobile = normalizePhoneDisplay(out.mobile);
  out.office_phone = normalizePhoneDisplay(out.office_phone);
  out.whatsapp = normalizePhoneDisplay(out.whatsapp);

  const mobileDigits = out.mobile ? digitsOnly(out.mobile) : "";
  const officeDigits = out.office_phone ? digitsOnly(out.office_phone) : "";
  let waDigits = out.whatsapp ? digitsOnly(out.whatsapp) : "";

  // WhatsApp field should not mirror mobile unless explicitly a second WA line on the card.
  if (waDigits && mobileDigits && waDigits === mobileDigits) {
    out.whatsapp = null;
    waDigits = "";
  }

  // Numbers mis-assigned to WhatsApp without a mobile — treat as mobile.
  if (!out.mobile && out.whatsapp) {
    out.mobile = out.whatsapp;
    out.whatsapp = null;
  }

  if (mobileDigits && officeDigits && mobileDigits === officeDigits) {
    out.office_phone = null;
  }

  out.additional_contacts = coerceAdditionalContacts(out.additional_contacts);
  if (out.additional_contacts?.length) {
    out.additional_contacts = out.additional_contacts
      .map((c) => normalizeContact(c))
      .filter((c): c is AdditionalContact => c != null);

    // Move primary person's number out of additional_contacts if duplicated at top level.
    const primaryDigits = new Set([mobileDigits, officeDigits, waDigits].filter(Boolean));
    out.additional_contacts = out.additional_contacts.filter((c) => {
      const d = c.mobile ? digitsOnly(c.mobile) : "";
      return !d || !primaryDigits.has(d) || Boolean(c.full_name?.trim());
    });
  }

  if (out.additional_contacts?.length && !out.additional_text?.trim()) {
    out.additional_text = summarizeAdditionalContacts(out.additional_contacts);
  }

  // Company-only cards: use company as display name when no person is listed.
  if (!out.full_name?.trim() && out.company_name?.trim()) {
    out.full_name = out.company_name.trim();
  }

  return out;
}

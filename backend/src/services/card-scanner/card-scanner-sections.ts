import type { ExtractedContactData } from "./types.js";

const STREET_HINT =
  /\d|road|street|st\.|lane|avenue|ave|marg|nagar|colony|sector|floor|plot|shop|office|building|bldg|industrial|complex|estate|park|tower|plaza|chowk|bazaar|market|highway|hwy|pincode|pin/i;

/** True when the card has a street-level address, not just a city or region. */
export function hasFullAddress(data: ExtractedContactData): boolean {
  const line = data.address?.trim() ?? "";
  if (!line || line.length < 6) return false;

  const city = data.city?.trim().toLowerCase() ?? "";
  const normalized = line.toLowerCase();
  if (city && normalized === city) return false;

  const looksLikeStreet = STREET_HINT.test(line) || line.split(/\s+/).length >= 4;
  if (!looksLikeStreet) return false;

  const hasLocality = Boolean(data.city?.trim() || data.state?.trim() || data.postal_code?.trim());
  return hasLocality || line.split(/\s+/).length >= 5;
}

export function fullAddressMapsQuery(data: ExtractedContactData): string | null {
  if (!hasFullAddress(data)) return null;
  const query = [data.address, data.city, data.state, data.postal_code, data.country]
    .filter(Boolean)
    .join(", ")
    .trim();
  return query || null;
}

function hasIconSocial(data: ExtractedContactData): boolean {
  return Boolean(
    data.instagram?.trim() ||
      data.linkedin?.trim() ||
      data.facebook?.trim() ||
      data.youtube?.trim() ||
      data.twitter?.trim(),
  );
}

/** Profile sections to show for a scanned card — only fields present on the card. */
export function cardScannerSectionKeys(data: ExtractedContactData): string[] {
  const keys: string[] = ["header"];

  if (hasIconSocial(data)) keys.push("socials");
  if (data.mobile?.trim() || data.office_phone?.trim()) keys.push("cta_call");
  if (data.whatsapp?.trim() || data.mobile?.trim()) keys.push("cta_whatsapp");
  if (data.email?.trim() || data.secondary_email?.trim()) keys.push("cta_email");
  if (data.website?.trim()) keys.push("cta_website");
  if (hasFullAddress(data)) keys.push("cta_directions");

  keys.push("contact_save");
  return keys;
}

export function cardScannerSectionKeysMatch(current: string[], expected: string[]): boolean {
  if (current.length !== expected.length) return false;
  return current.every((key, i) => key === expected[i]);
}

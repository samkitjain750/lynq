const digitsOnly = (s: string) => s.replace(/\D/g, "");

export function isPhoneUrl(raw: string): boolean {
  return raw.trim().toLowerCase().startsWith("tel:");
}

export function phoneDigitsFromUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (isPhoneUrl(trimmed)) return digitsOnly(trimmed.slice(4));
  return digitsOnly(trimmed);
}

export function buildPhoneUrl(phone: string): string {
  const digits = phoneDigitsFromUrl(phone);
  if (!digits) return "";
  return `tel:+${digits}`;
}

/** Display value for link inputs (e.g. +919876543210). */
export function phonePathInput(raw: string): string {
  const digits = phoneDigitsFromUrl(raw);
  return digits ? `+${digits}` : "";
}

export function syncPhoneFieldsFromUrl(raw: string): string {
  if (!isPhoneUrl(raw)) return raw.replace(/^https?:\/\//i, "");
  return phonePathInput(raw);
}

export function finalizePhoneUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (isPhoneUrl(trimmed)) return buildPhoneUrl(trimmed);
  return buildPhoneUrl(trimmed);
}

export function isPhoneDialInput(raw: string): boolean {
  const t = raw.trim();
  if (!t || isPhoneUrl(t)) return false;
  if (/^\+?\d[\d\s-]{6,}$/.test(t)) return true;
  return false;
}

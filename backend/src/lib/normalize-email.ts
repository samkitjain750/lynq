/** Trim and lowercase for consistent login lookups and storage. */
export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

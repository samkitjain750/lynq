/** Remove display name prefix from bio — name is shown separately on the profile. */
export function sanitizeProfileBio(
  bio: string | null | undefined,
  displayName: string | null | undefined,
): string | null {
  if (!bio?.trim()) return null;
  let text = bio.trim();
  const name = displayName?.trim();
  if (!name) return text;

  const nameLower = name.toLowerCase();
  if (text.toLowerCase().startsWith(nameLower)) {
    text = text.slice(name.length).trim();
    if (text.toLowerCase().startsWith(" is ")) {
      text = text.slice(4).trim();
    }
    text = text.replace(/^[,.\-–—:;\s]+/, "").trim();
  }

  return text || null;
}

import * as users from "../../db/users.js";

export function slugifyUsername(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "profile";
}

export async function generateUniqueUsername(baseName: string): Promise<string> {
  let base = slugifyUsername(baseName);
  if (base.length < 3) base = `user-${base}`;
  let candidate = base;
  let i = 0;
  while (await users.findUserByUsername(candidate)) {
    i += 1;
    candidate = `${base}-${i}`;
  }
  return candidate;
}

export function generatePlaceholderEmail(username: string): string {
  const domain = process.env.CARD_SCANNER_EMAIL_DOMAIN ?? "cards.ly-nq.it";
  return `${username}@${domain}`;
}

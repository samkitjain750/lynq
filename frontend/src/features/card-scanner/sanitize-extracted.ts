import type { ExtractedContactData } from "./types";

function toNullableString(value: unknown): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function toServices(value: unknown): string[] | null {
  if (value == null || value === "") return null;
  if (Array.isArray(value)) {
    const items = value.map((item) => String(item).trim()).filter(Boolean);
    return items.length > 0 ? items : null;
  }
  return String(value)
    .split(/[,;|]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function sanitizeExtractedPayload(payload: Partial<ExtractedContactData>): Partial<ExtractedContactData> {
  const out: Partial<ExtractedContactData> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (key === "services") {
      out.services = toServices(value);
      continue;
    }
    if (value == null) {
      out[key as keyof ExtractedContactData] = null;
      continue;
    }
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      out[key as keyof ExtractedContactData] = toNullableString(value) as never;
    }
  }
  return out;
}

export function slugifyProfileUsername(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "profile";
}

export const PROFILE_USERNAME_RE = /^[a-z0-9-]{3,40}$/;

export function isValidProfileUsername(value: string): boolean {
  return PROFILE_USERNAME_RE.test(value.trim().toLowerCase());
}

export function isValidProfileEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function apiErrorMessage(err: unknown, fallback: string) {
  return (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? fallback;
}

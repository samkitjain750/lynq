import { z } from "zod";

export const mediaUrlSchema = z
  .union([
    z.string().url(),
    z.string().regex(/^\/uploads\/[^/]+$/),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((v) => (v === "" ? null : v));

/** Store and return relative /uploads/ paths for same-origin loading. */
export function normalizeMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/uploads/")) return url;
  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith("/uploads/")) return parsed.pathname;
  } catch {
    // not an absolute URL
  }
  return url;
}

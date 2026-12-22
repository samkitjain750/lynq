function normalizeWebsite(url: string): string {
  const t = url.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t.replace(/^\/\//, "")}`;
}

/** Normalize OCR/QR social handles and partial URLs into clickable links. */
export function normalizeSocialUrl(platform: string, raw: string): string {
  const t = raw.trim();
  if (!t) return "";

  if (/^https?:\/\//i.test(t)) return t;

  const handle = t.replace(/^@+/, "");
  const p = platform === "twitter" ? "x" : platform;

  if (p === "instagram") {
    if (/instagram\.com/i.test(t)) return normalizeWebsite(t);
    return `https://instagram.com/${handle}`;
  }
  if (p === "x") {
    if (/^(twitter|x)\.com/i.test(t)) return normalizeWebsite(t);
    return `https://x.com/${handle}`;
  }
  if (p === "linkedin") {
    if (/linkedin\.com/i.test(t)) return normalizeWebsite(t);
    return `https://linkedin.com/in/${handle}`;
  }
  if (p === "facebook") {
    if (/facebook\.com/i.test(t)) return normalizeWebsite(t);
    return `https://facebook.com/${handle}`;
  }
  if (p === "youtube") {
    if (/youtube\.com|youtu\.be/i.test(t)) return normalizeWebsite(t);
    return `https://youtube.com/@${handle}`;
  }

  return normalizeWebsite(t);
}

export function socialPlatformId(platform: string): string {
  return platform === "twitter" ? "x" : platform;
}

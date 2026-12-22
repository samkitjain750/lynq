const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/** Repair and normalize link URLs for storage and navigation. */
export function normalizeLinkUrl(value: string): string {
  const t = value.trim();
  if (!t) return "";
  if (/^https?:\/\/mailto:/i.test(t)) return t.replace(/^https?:\/\//i, "");
  if (/^mailto:/i.test(t)) return t;
  if (/^tel:/i.test(t)) return t;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return `mailto:${t}`;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

/** Reject javascript:, data:, vbscript:, and other dangerous schemes. */
export function isSafePublicUrl(value: string): boolean {
  const v = normalizeLinkUrl(value);
  if (!v) return false;

  if (v.toLowerCase().startsWith("tel:")) {
    return /^tel:\+?\d[\d\s\-().]{5,}$/i.test(v);
  }

  if (v.toLowerCase().startsWith("mailto:")) {
    try {
      const u = new URL(v);
      return u.protocol === "mailto:" && u.pathname.includes("@");
    } catch {
      return false;
    }
  }

  try {
    const u = new URL(v);
    if (!ALLOWED_PROTOCOLS.has(u.protocol)) return false;
    if (u.protocol === "http:" || u.protocol === "https:") {
      return Boolean(u.hostname);
    }
    return true;
  } catch {
    return false;
  }
}

/** Safe redirect target — same-origin paths or allowlisted external https URLs. */
export function isSafeRedirectTarget(target: string, frontendOrigin: string): boolean {
  const t = target.trim();
  if (!t) return false;

  if (t.startsWith("/") && !t.startsWith("//")) {
    return !t.toLowerCase().startsWith("/javascript:");
  }

  if (!t.startsWith("http://") && !t.startsWith("https://")) {
    return false;
  }

  try {
    const u = new URL(t);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const front = new URL(frontendOrigin);
    if (u.origin === front.origin) return true;
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

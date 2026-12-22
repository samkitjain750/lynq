const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

export function normalizeLinkUrl(value: string): string {
  let t = value.trim();
  if (!t) return "";
  // Accidental wrappers from email/sync bugs: mailto:https://… or https://mailto:…
  if (/^mailto:https?:\/\//i.test(t)) t = t.replace(/^mailto:/i, "");
  if (/^https?:\/\/mailto:/i.test(t)) t = t.replace(/^https?:\/\//i, "");
  if (/^mailto:/i.test(t)) return t;
  if (/^tel:/i.test(t)) return t;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return `mailto:${t}`;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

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
    return ALLOWED_PROTOCOLS.has(u.protocol) && Boolean(u.hostname);
  } catch {
    return false;
  }
}

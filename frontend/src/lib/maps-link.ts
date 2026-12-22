import { normalizeLinkUrl } from "@/lib/contact-urls";

/** Strip accidental `mailto:` / scheme wrappers from Maps URLs. */
export function sanitizeMapsUrl(raw: string): string {
  let t = (raw ?? "").trim();
  if (!t) return "";
  // Common paste/sync bug: mailto:https://www.google.com/maps/...
  t = t.replace(/^mailto:/i, "");
  t = t.replace(/^https?:\/\/mailto:/i, "");
  return normalizeLinkUrl(t);
}

export function isGoogleMapsUrl(raw: string | null | undefined): boolean {
  const url = sanitizeMapsUrl(raw ?? "").toLowerCase();
  if (!url) return false;
  return (
    url.includes("maps.google.") ||
    url.includes("google.com/maps") ||
    url.includes("google.co.in/maps") ||
    url.includes("maps.app.goo.gl") ||
    url.includes("goo.gl/maps") ||
    url.includes("g.page/")
  );
}

export type MapsDisplay = "embed" | "button";

/** True when a maps link should render the embedded map card (default). */
export function shouldShowMapsEmbed(link: { url: string; maps_display?: MapsDisplay | null }): boolean {
  return isGoogleMapsUrl(link.url) && (link.maps_display ?? "embed") !== "button";
}

function isShortMapsUrl(url: string): boolean {
  return /maps\.app\.goo\.gl|goo\.gl\/maps|g\.page\//i.test(url);
}

function isGenericMapsTitle(title: string): boolean {
  return /^(google\s*)?maps?$|^(get\s+)?directions?$|^location$|^shop location$/i.test(title.trim());
}

/** Human-readable place label from a Maps URL (query, place name, plus code, etc.). */
export function mapsPlaceLabel(raw: string): string | null {
  const normalized = sanitizeMapsUrl(raw);
  if (!normalized) return null;

  try {
    const u = new URL(normalized);
    const q = u.searchParams.get("q") ?? u.searchParams.get("query");
    if (q?.trim()) {
      const decoded = decodeURIComponent(q.replace(/\+/g, " ")).trim();
      // Ignore when q is itself a URL (short-link embed fallback)
      if (decoded && !/^https?:\/\//i.test(decoded) && !isGoogleMapsUrl(decoded)) return decoded;
    }

    const placeMatch = u.pathname.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch?.[1]) {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
    }

    const searchMatch = u.pathname.match(/\/maps\/search\/([^/]+)/i);
    if (searchMatch?.[1]) {
      return decodeURIComponent(searchMatch[1].replace(/\+/g, " ")).trim();
    }

    const dirMatch = u.pathname.match(/\/maps\/dir\/([^/]+)/i);
    if (dirMatch?.[1] && dirMatch[1] !== "") {
      const parts = u.pathname.split("/").filter(Boolean);
      const last = parts[parts.length - 1];
      if (last && last !== "dir") {
        return decodeURIComponent(last.replace(/\+/g, " ")).trim();
      }
    }
  } catch {
    // fall through
  }

  return null;
}

function mapsCoords(raw: string): { lat: number; lng: number } | null {
  try {
    const normalized = sanitizeMapsUrl(raw);
    const u = new URL(normalized);
    const at = u.pathname.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
    if (at) return { lat: Number(at[1]), lng: Number(at[2]) };

    // Share links often use !3dLAT!4dLNG
    const bang = normalized.match(/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/);
    if (bang) return { lat: Number(bang[1]), lng: Number(bang[2]) };

    const q = u.searchParams.get("q") ?? "";
    const coordQ = q.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
    if (coordQ) return { lat: Number(coordQ[1]), lng: Number(coordQ[2]) };
  } catch {
    // ignore
  }
  return null;
}

function googleEmbedFromQuery(query: string, zoom = 15): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed`;
}

/** Embeddable Maps URL (no API key). Falls back to query / coords / title when possible. */
export function mapsEmbedUrl(raw: string, titleHint?: string): string | null {
  const normalized = sanitizeMapsUrl(raw);
  if (!normalized || !isGoogleMapsUrl(normalized)) return null;

  // Already an embed URL
  if (/output=embed/i.test(normalized) || /\/maps\/embed/i.test(normalized)) {
    return normalized;
  }

  const coords = mapsCoords(normalized);
  if (coords) {
    return googleEmbedFromQuery(`${coords.lat},${coords.lng}`);
  }

  const label = mapsPlaceLabel(normalized);
  if (label) {
    return googleEmbedFromQuery(label);
  }

  const hint = titleHint?.trim();
  if (hint && !isGenericMapsTitle(hint)) {
    return googleEmbedFromQuery(hint);
  }

  // Short links without place/coords can't be resolved server-side — no reliable embed
  if (isShortMapsUrl(normalized)) return null;

  return googleEmbedFromQuery(normalized);
}

export function mapsDirectionsUrl(raw: string): string {
  const normalized = sanitizeMapsUrl(raw);
  if (!normalized) return "";
  if (isShortMapsUrl(normalized)) return normalized;

  const coords = mapsCoords(normalized);
  if (coords) {
    return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`;
  }

  const label = mapsPlaceLabel(normalized);
  if (label) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(label)}`;
  }

  return normalized.startsWith("http") ? normalized : `https://maps.google.com/?q=${encodeURIComponent(normalized)}`;
}

import { createRequire } from "module";
import type { Request } from "express";

const require = createRequire(import.meta.url);
// geoip-lite is CommonJS; keep require() for ESM builds.
const geoip = require("geoip-lite") as {
  lookup: (ip: string) => { country?: string } | null;
};

const REGION_NAMES =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

/** Cloudflare / CDN country headers (ISO 3166-1 alpha-2). */
const COUNTRY_HEADERS = [
  "cf-ipcountry",
  "cloudfront-viewer-country",
  "x-vercel-ip-country",
  "x-country-code",
  "x-geo-country",
] as const;

export function parseUserAgent(ua: string | undefined) {
  const s = ua ?? "";
  let device = "desktop";
  if (/mobile|android|iphone|ipod/i.test(s)) device = "mobile";
  else if (/ipad|tablet/i.test(s)) device = "tablet";

  let browser = "other";
  if (/edg/i.test(s)) browser = "Edge";
  else if (/chrome/i.test(s)) browser = "Chrome";
  else if (/safari/i.test(s)) browser = "Safari";
  else if (/firefox/i.test(s)) browser = "Firefox";

  return { device, browser };
}

export function getClientIp(req: { headers: Record<string, string | string[] | undefined>; ip?: string }) {
  const forwarded = req.headers["x-forwarded-for"];
  let ip: string | null = null;
  if (typeof forwarded === "string") ip = forwarded.split(",")[0]?.trim() ?? null;
  else if (Array.isArray(forwarded) && forwarded[0]) ip = String(forwarded[0]).split(",")[0]?.trim() ?? null;
  else ip = req.ip ?? null;
  return normalizeIp(ip);
}

/** Unwrap IPv4-mapped IPv6 (::ffff:1.2.3.4) and trim. */
export function normalizeIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  let value = ip.trim();
  if (value.startsWith("::ffff:")) value = value.slice(7);
  if (value.startsWith("[") && value.endsWith("]")) value = value.slice(1, -1);
  return value || null;
}

function isPrivateOrLocalIp(ip: string): boolean {
  if (ip === "127.0.0.1" || ip === "::1" || ip === "0.0.0.0" || ip === "localhost") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  return false;
}

function normalizeCountryCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (!code || code === "XX" || code === "T1" || code === "A1" || code === "A2") return null;
  if (!/^[A-Z]{2}$/.test(code)) return null;
  return code;
}

export function countryCodeFromIp(ip: string | null | undefined): string | null {
  const normalized = normalizeIp(ip);
  if (!normalized || isPrivateOrLocalIp(normalized)) return null;
  try {
    const hit = geoip.lookup(normalized);
    return normalizeCountryCode(hit?.country);
  } catch {
    return null;
  }
}

export function countryNameFromCode(code: string | null | undefined): string | null {
  const normalized = normalizeCountryCode(code);
  if (!normalized) return null;
  try {
    return REGION_NAMES?.of(normalized) ?? normalized;
  } catch {
    return normalized;
  }
}

/** Prefer CDN geo header; fall back to IP → country lookup. Returns English country name. */
export function resolveRequestCountry(req: Request): string | null {
  for (const header of COUNTRY_HEADERS) {
    const raw = req.headers[header];
    const value = Array.isArray(raw) ? raw[0] : raw;
    const code = normalizeCountryCode(value);
    if (code) return countryNameFromCode(code);
  }
  return countryNameFromCode(countryCodeFromIp(getClientIp(req)));
}

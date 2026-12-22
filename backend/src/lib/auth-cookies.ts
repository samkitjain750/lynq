import type { CookieOptions } from "express";

const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;

function baseCookieOptions(): Pick<CookieOptions, "secure" | "sameSite" | "path" | "domain"> {
  const isProd = process.env.NODE_ENV === "production";
  const domain = process.env.COOKIE_DOMAIN?.trim();

  return {
    secure: isProd,
    // Cross-subdomain (ly-nq.it → api.ly-nq.it): SameSite=None required for credentialed fetch.
    sameSite: isProd && domain ? "none" : "lax",
    path: "/",
    ...(domain ? { domain } : {}),
  };
}

export function accessCookieOptions(): CookieOptions {
  return {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: ACCESS_MAX_AGE_MS,
  };
}

export function refreshCookieOptions(): CookieOptions {
  return {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: REFRESH_MAX_AGE_MS,
  };
}

export function clearAuthCookieOptions(): CookieOptions {
  return {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: 0,
  };
}

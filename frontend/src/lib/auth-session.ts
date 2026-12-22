const REFRESH_TOKEN_KEY = "refreshToken";

/** In-memory access token; refresh token in sessionStorage (survives reload, works cross-origin). */
let accessToken: string | null = null;

export function getAccessToken() {
  return accessToken;
}

export function getRefreshToken() {
  try {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setSession(tokens: { accessToken: string; refreshToken?: string | null }) {
  accessToken = tokens.accessToken;
  try {
    if (tokens.refreshToken) {
      sessionStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    }
  } catch {
    /* private browsing */
  }
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function clearSession() {
  accessToken = null;
  try {
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event("auth:session-expired"));
}

const MOBILE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

const SHORT_HOST = /^(maps\.app\.goo\.gl|goo\.gl)$/i;

function isMapsHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === "maps.app.goo.gl" ||
    h === "goo.gl" ||
    h === "g.page" ||
    h === "maps.google.com" ||
    h.endsWith(".google.com") ||
    h.endsWith(".google.co.in") ||
    (h.includes("google.") && h.includes("maps"))
  );
}

export function isShortGoogleMapsUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return SHORT_HOST.test(u.hostname) || (u.hostname.toLowerCase() === "g.page");
  } catch {
    return false;
  }
}

/** Follow short Maps links (mobile UA returns a 302 to the full place URL). */
export async function resolveGoogleMapsUrl(raw: string): Promise<string | null> {
  let input = raw.trim();
  if (!input) return null;
  if (/^mailto:https?:\/\//i.test(input)) input = input.replace(/^mailto:/i, "");
  if (!/^https?:\/\//i.test(input)) input = `https://${input}`;

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return null;
  }
  if (!isMapsHost(parsed.hostname) && !SHORT_HOST.test(parsed.hostname) && parsed.hostname.toLowerCase() !== "g.page") {
    return null;
  }
  if (!isShortGoogleMapsUrl(input)) {
    return input;
  }

  try {
    const res = await fetch(input, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent": MOBILE_UA,
        Accept: "text/html,application/xhtml+xml",
      },
    });
    const location = res.headers.get("location");
    if (location) {
      const absolute = new URL(location, input).toString();
      if (isMapsHost(new URL(absolute).hostname)) return absolute;
    }
    if (res.ok || (res.status >= 300 && res.status < 400)) {
      // Some environments auto-follow; prefer final URL when available
      if (res.url && res.url !== input && isMapsHost(new URL(res.url).hostname)) {
        return res.url;
      }
    }
  } catch {
    return null;
  }

  return null;
}

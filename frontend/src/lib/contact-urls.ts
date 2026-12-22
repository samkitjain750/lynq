import { getSocialPlatform } from "@/lib/social-platforms";
import { buildPhoneUrl, phoneDigitsFromUrl } from "@/lib/phone-link";

export type SocialUrlConfig = {
  prefix: string;
  placeholder: string;
  /** Extract user-facing value from a stored URL */
  fromUrl: (url: string) => string;
  /** Build full URL from user input */
  toUrl: (input: string) => string;
};

const digitsOnly = (s: string) => s.replace(/\D/g, "");

const stripAt = (s: string) => s.replace(/^@+/, "").trim();

function hostPath(url: string): { host: string; path: string } | null {
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return { host: u.hostname.replace(/^www\./, ""), path: u.pathname.replace(/^\/+/, "") };
  } catch {
    return null;
  }
}

const SOCIAL_URL_CONFIG: Record<string, SocialUrlConfig> = {
  instagram: {
    prefix: "instagram.com/",
    placeholder: "username",
    fromUrl: (url) => hostPath(url)?.path.split("/")[0] ?? url,
    toUrl: (input) => `https://instagram.com/${stripAt(input)}`,
  },
  facebook: {
    prefix: "facebook.com/",
    placeholder: "pagename",
    fromUrl: (url) => hostPath(url)?.path.split("/")[0] ?? url,
    toUrl: (input) => `https://facebook.com/${stripAt(input)}`,
  },
  x: {
    prefix: "x.com/",
    placeholder: "username",
    fromUrl: (url) => {
      const p = hostPath(url);
      if (!p) return url;
      if (p.host.includes("twitter.com") || p.host === "x.com") return p.path.split("/")[0] ?? url;
      return url;
    },
    toUrl: (input) => `https://x.com/${stripAt(input)}`,
  },
  linkedin: {
    prefix: "linkedin.com/in/",
    placeholder: "username",
    fromUrl: (url) => {
      const p = hostPath(url);
      if (!p) return url;
      const parts = p.path.split("/");
      const idx = parts.indexOf("in");
      return idx >= 0 && parts[idx + 1] ? parts[idx + 1] : parts[0] ?? url;
    },
    toUrl: (input) => `https://linkedin.com/in/${stripAt(input)}`,
  },
  youtube: {
    prefix: "youtube.com/@",
    placeholder: "channel",
    fromUrl: (url) => {
      const p = hostPath(url);
      if (!p) return url;
      if (p.path.startsWith("@")) return p.path.slice(1).split("/")[0];
      if (p.path.startsWith("channel/")) return p.path.replace("channel/", "").split("/")[0];
      return p.path.split("/")[0] ?? url;
    },
    toUrl: (input) => {
      const v = stripAt(input);
      return v.startsWith("channel/") || v.includes("/")
        ? `https://youtube.com/${v}`
        : `https://youtube.com/@${v}`;
    },
  },
  pinterest: {
    prefix: "pinterest.com/",
    placeholder: "username",
    fromUrl: (url) => hostPath(url)?.path.split("/")[0] ?? url,
    toUrl: (input) => `https://pinterest.com/${stripAt(input)}`,
  },
  whatsapp: {
    prefix: "wa.me/",
    placeholder: "9876543210",
    fromUrl: (url) => {
      const p = hostPath(url);
      if (!p) return digitsOnly(url);
      if (p.host.includes("wa.me") || p.host.includes("whatsapp")) return digitsOnly(p.path);
      const phone = url.match(/phone=(\d+)/i)?.[1];
      return phone ?? digitsOnly(url);
    },
    toUrl: (input) => {
      const d = digitsOnly(input);
      return d ? `https://wa.me/${d}` : "";
    },
  },
  whatsapp_channel: {
    prefix: "whatsapp.com/channel/",
    placeholder: "channel-id",
    fromUrl: (url) => {
      const p = hostPath(url);
      if (!p) return url.replace(/^https?:\/\/(www\.)?whatsapp\.com\/channel\//i, "");
      if (p.host.includes("whatsapp.com") && p.path.startsWith("channel/")) {
        return p.path.replace(/^channel\//, "").split("/")[0] ?? url;
      }
      return url;
    },
    toUrl: (input) => {
      const v = stripAt(input).replace(/^channel\//, "");
      return v ? `https://whatsapp.com/channel/${v}` : "";
    },
  },
  telegram: {
    prefix: "t.me/",
    placeholder: "username",
    fromUrl: (url) => {
      const p = hostPath(url);
      if (!p) return stripAt(url);
      if (p.host === "t.me" || p.host.endsWith("telegram.me")) return p.path.split("/")[0] ?? url;
      return url;
    },
    toUrl: (input) => `https://t.me/${stripAt(input)}`,
  },
  phone: {
    prefix: "tel:+",
    placeholder: "9876543210",
    fromUrl: (url) => phoneDigitsFromUrl(url),
    toUrl: (input) => buildPhoneUrl(input),
  },
  maps: {
    prefix: "maps.google.com/",
    placeholder: "Your business name or address",
    fromUrl: (url) => url,
    toUrl: (input) => {
      const t = input.trim();
      if (!t) return "";
      if (/^https?:\/\//i.test(t)) return t;
      return `https://maps.google.com/?q=${encodeURIComponent(t)}`;
    },
  },
};

export function getSocialUrlConfig(platform: string): SocialUrlConfig | null {
  return SOCIAL_URL_CONFIG[platform] ?? null;
}

export function socialInputFromUrl(platform: string, url: string): string {
  const raw = url.trim();
  if (!raw) return "";
  const cfg = getSocialUrlConfig(platform);
  if (!cfg) return raw;
  if (/^tel:/i.test(raw)) return cfg.fromUrl(raw);
  if (/^https?:\/\//i.test(raw)) return cfg.fromUrl(raw);
  const barePrefix = cfg.prefix.replace(/^https?:\/\//, "");
  const lower = raw.toLowerCase();
  if (lower.startsWith(barePrefix.toLowerCase())) {
    return stripAt(raw.slice(barePrefix.length).replace(/^\/+/, ""));
  }
  if (lower.startsWith(`www.${barePrefix.toLowerCase()}`)) {
    return stripAt(raw.slice(`www.${barePrefix}`.length).replace(/^\/+/, ""));
  }
  return stripAt(raw);
}

export function buildSocialUrl(platform: string, input: string): string {
  const raw = input.trim();
  if (!raw) return "";
  const cfg = getSocialUrlConfig(platform);
  if (!cfg) return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const slug = socialInputFromUrl(platform, raw);
  if (!slug) return "";
  return cfg.toUrl(slug);
}

export type PaymentMethodId = "upi" | "gpay" | "paytm" | "phonepe";

export type PaymentMethod = {
  id: PaymentMethodId;
  name: string;
  prefix: string;
  placeholder: string;
  hint: string;
};

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "upi",
    name: "UPI ID",
    prefix: "upi://pay?pa=",
    placeholder: "name@okaxis",
    hint: "Opens any UPI app on the payment screen",
  },
  {
    id: "gpay",
    name: "Google Pay",
    prefix: "UPI ",
    placeholder: "name@okaxis or mobile",
    hint: "UPI ID preferred; mobile uses UPI deep link",
  },
  {
    id: "paytm",
    name: "Paytm",
    prefix: "+91 ",
    placeholder: "9876543210",
    hint: "Opens Paytm send-money screen",
  },
  {
    id: "phonepe",
    name: "PhonePe",
    prefix: "UPI ",
    placeholder: "name@ybl or mobile",
    hint: "UPI ID preferred; mobile uses UPI deep link",
  },
];

export function getPaymentMethod(id: string) {
  return PAYMENT_METHODS.find((p) => p.id === id);
}

function indiaMobile(digits: string): string {
  const d = digitsOnly(digits);
  if (d.length === 10) return `91${d}`;
  if (d.length === 12 && d.startsWith("91")) return d;
  return d;
}

export function buildPaymentUrl(type: PaymentMethodId, input: string): string {
  const v = input.trim();
  if (!v) return "";

  switch (type) {
    case "upi":
      return `upi://pay?pa=${encodeURIComponent(v)}`;
    case "gpay":
      if (v.includes("@")) return `upi://pay?pa=${encodeURIComponent(v)}`;
      return `upi://pay?pa=${encodeURIComponent(`${indiaMobile(v)}@paytm`)}`;
    case "paytm": {
      const mobile = indiaMobile(v);
      return mobile ? `paytmmp://cash_wallet?featuretype=money_transfer&recipient=${mobile}` : "";
    }
    case "phonepe":
      if (v.includes("@")) return `phonepe://pay?pa=${encodeURIComponent(v)}`;
      return `upi://pay?pa=${encodeURIComponent(`${indiaMobile(v)}@ybl`)}`;
    default:
      return v;
  }
}

export function paymentInputFromUrl(type: PaymentMethodId, url: string): string {
  if (!url.trim()) return "";
  try {
    if (type === "upi" && url.startsWith("upi://")) {
      const u = new URL(url);
      return decodeURIComponent(u.searchParams.get("pa") ?? "");
    }
    if (type === "paytm" && url.includes("paytmmp://")) {
      const m = url.match(/recipient=(\d+)/i);
      if (m) return m[1].replace(/^91/, "");
    }
    if ((type === "gpay" || type === "phonepe") && url.startsWith("upi://")) {
      const u = new URL(url);
      const pa = decodeURIComponent(u.searchParams.get("pa") ?? "");
      if (pa.includes("@")) return pa.split("@")[0].replace(/^91/, "") || pa;
      return pa;
    }
  } catch {
    // fall through
  }
  return url;
}

export function socialPlaceholder(platform: string): string {
  return getSocialUrlConfig(platform)?.placeholder ?? getSocialPlatform(platform)?.placeholder ?? "https://…";
}

/** Repair and normalize link URLs for storage and navigation. */
export function normalizeLinkUrl(input: string): string {
  let t = input.trim();
  if (!t) return "";
  // Accidental wrappers from email/sync bugs: mailto:https://… or https://mailto:…
  if (/^mailto:https?:\/\//i.test(t)) t = t.replace(/^mailto:/i, "");
  if (/^https?:\/\/mailto:/i.test(t)) t = t.replace(/^https?:\/\//i, "");
  if (/^mailto:/i.test(t)) return t;
  if (/^tel:/i.test(t)) return t;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return `mailto:${t}`;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

/** Strip scheme for https:// prefixed link inputs */
export function linkInputFromUrl(url: string): string {
  const normalized = normalizeLinkUrl(url);
  if (/^mailto:/i.test(normalized)) return normalized.replace(/^mailto:/i, "");
  return normalized.replace(/^https?:\/\//i, "");
}

/** Build a full link URL from user input */
export function buildLinkUrl(input: string): string {
  return normalizeLinkUrl(input);
}

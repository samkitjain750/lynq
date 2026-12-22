import type { IdentityPreviewConfig } from "@/lib/identity-gallery";
import type { ThemeLike } from "@/lib/theme-styles";

const SOCIALS_BY_TEMPLATE: Record<string, string[]> = {
  blank_profile: [],
  "creator-pro": ["youtube", "instagram", "x", "twitter"],
  "business-card": ["phone", "whatsapp", "instagram", "linkedin"],
  "wedding-invitation": ["instagram", "whatsapp", "website", "email"],
  "wedding-couple": ["instagram", "whatsapp", "website", "email"],
  "student-portfolio": ["github", "linkedin", "email", "website"],
  "company-profile": ["linkedin", "website", "email", "phone"],
  "personal-brand": ["linkedin", "instagram", "email", "website"],
  "local-business": ["phone", "whatsapp", "instagram", "website"],
};

const SOCIAL_URLS: Record<string, string> = {
  phone: "tel:+10000000000",
  whatsapp: "https://wa.me/10000000000",
  instagram: "https://instagram.com",
  linkedin: "https://linkedin.com",
  youtube: "https://youtube.com",
  twitter: "https://twitter.com",
  github: "https://github.com",
  email: "mailto:hello@example.com",
  website: "https://example.com",
};

function mockLinkUrl(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("call")) return "tel:+10000000000";
  if (t.includes("whatsapp")) return "https://wa.me/10000000000";
  if (t.includes("youtube")) return "https://youtube.com";
  if (t.includes("instagram")) return "https://instagram.com";
  if (t.includes("github")) return "https://github.com";
  if (t.includes("linkedin")) return "https://linkedin.com";
  if (t.includes("email")) return "mailto:hello@example.com";
  if (t.includes("rsvp")) return "https://example.com/rsvp";
  if (t.includes("direction") || t.includes("location") || t.includes("venue") || t.includes("maps")) {
    return "https://maps.google.com";
  }
  return "https://example.com";
}

function avatarPlaceholder(name: string): string {
  const encoded = encodeURIComponent(name.replace(/\s+/g, "+"));
  return `https://ui-avatars.com/api/?name=${encoded}&size=256&background=random&color=fff&bold=true`;
}

function isLightColor(hex: string): boolean {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return false;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160;
}

export function identityConfigToTheme(config: IdentityPreviewConfig): ThemeLike {
  const lightText = isLightColor(config.textColor);

  return {
    background_gradient: config.bg.startsWith("linear") ? config.bg : null,
    background_color: config.bg.startsWith("#") ? config.bg : lightText ? "#f8fafc" : "#0f172a",
    background_image: null,
    text_color: config.textColor,
    button_color: config.buttonBg,
    button_text_color: config.buttonText,
    button_style: "fill",
    button_radius: 999,
    button_shadow: "none",
    font_family: "Inter",
    avatar_shape: "circle",
    brand_logo: null,
  };
}

export function mockProfileFromIdentityConfig(config: IdentityPreviewConfig, templateId?: string) {
  const username = config.handle.replace(/^@/, "");
  const linkTitles = config.links.filter((l) => !/save contact/i.test(l));
  const showContactCard = config.links.some((l) => /save contact/i.test(l));

  const socialPlatforms = templateId
    ? (SOCIALS_BY_TEMPLATE[templateId] ?? ["instagram", "website", "email"])
    : ["instagram", "website", "email"];

  return {
    profile: {
      username,
      display_name: config.displayName,
      bio: config.bio ?? "Your links, one place.",
      avatar_url: avatarPlaceholder(config.displayName),
      verified: false,
    },
    links: linkTitles.slice(0, 3).map((title, index) => ({
      id: `mock-${templateId ?? "id"}-${index}`,
      title,
      url: mockLinkUrl(title),
      thumbnail: null,
      slug: null,
      featured: false,
    })),
    socials: socialPlatforms.slice(0, 4).map((platform, index) => ({
      id: `mock-social-${index}`,
      platform,
      url: SOCIAL_URLS[platform] ?? "https://example.com",
    })),
    theme: identityConfigToTheme(config),
    contactCard: showContactCard ? { enabled: true } : null,
  };
}

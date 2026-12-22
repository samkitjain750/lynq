/**
 * LYNQ brand assets — see brand/BRAND-GUIDELINES.md
 */
export const BRAND = {
  name: "LYNQ",
  domain: "ly-nq.it",
  tagline: "Just LYNQ It.",
  taglines: [
    "Just LYNQ It.",
    "One Profile. Unlimited Possibilities.",
    "Connect Everything.",
    "Grow Everywhere.",
    "Your Digital Headquarters.",
    "Link Everything. Switch Anything.",
  ] as const,
  logo: {
    /** White mark — for dark backgrounds */
    icon: "/brand/logos/lynq-it-favicon-white.webp",
    full: "/brand/logos/lynq-it-full-logo-white.webp",
    /** Colored mark — transparent background, for light surfaces */
    iconOnLight: "/brand/logos/lynq-it-favicon.webp",
    fullOnLight: "/brand/logos/lynq-it-full-logo.webp",
    /** @deprecated Use logo.full */
    primary: "/brand/logos/lynq-it-full-logo-white.webp",
    horizontalDark: "/brand/logos/lynq-it-full-logo-white.webp",
    horizontalLight: "/brand/logos/lynq-it-full-logo.webp",
    vertical: "/brand/logos/lynq-it-full-logo-white.webp",
    monoDark: "/brand/logos/lynq-it-full-logo-white.webp",
    monoLight: "/brand/logos/lynq-it-full-logo.webp",
  },
  icons: {
    favicon: "/brand/icons/favicon-48.png",
    app: "/brand/icons/app-icon.png",
    social: "/brand/logos/lynq-it-favicon.webp",
  },
  colors: {
    cyan: "#3CCBFF",
    blue: "#4A6CFF",
    purple: "#7A3CFF",
    bgDark: "#050816",
    bgSecondary: "#0F172A",
    textPrimary: "#FFFFFF",
    textSecondary: "#CBD5E1",
    accentPurple: "#A855F7",
    success: "#22C55E",
    warning: "#F59E0B",
    error: "#EF4444",
  },
  gradient: "linear-gradient(135deg, #3CCBFF 0%, #4A6CFF 50%, #7A3CFF 100%)",
} as const;

export type BrandLogoId = "full_color" | "full_white" | "icon_color" | "icon_white";

export const BRAND_LOGO_OPTIONS: {
  id: BrandLogoId;
  label: string;
  hint: string;
  src: string;
  /** Preview tile background */
  tile: "light" | "dark";
  full: boolean;
}[] = [
  {
    id: "full_color",
    label: "Full · color",
    hint: "Best on light backgrounds",
    src: "/brand/logos/lynq-it-full-logo.webp",
    tile: "light",
    full: true,
  },
  {
    id: "full_white",
    label: "Full · white",
    hint: "Best on dark backgrounds",
    src: "/brand/logos/lynq-it-full-logo-white.webp",
    tile: "dark",
    full: true,
  },
  {
    id: "icon_color",
    label: "Icon · color",
    hint: "Compact mark on light",
    src: "/brand/logos/lynq-it-favicon.webp",
    tile: "light",
    full: false,
  },
  {
    id: "icon_white",
    label: "Icon · white",
    hint: "Compact mark on dark",
    src: "/brand/logos/lynq-it-favicon-white.webp",
    tile: "dark",
    full: false,
  },
];

const LOGO_SRC: Record<BrandLogoId, string> = {
  full_color: BRAND.logo.fullOnLight,
  full_white: BRAND.logo.full,
  icon_color: BRAND.logo.iconOnLight,
  icon_white: BRAND.logo.icon,
};

export function isBrandLogoId(value: string | null | undefined): value is BrandLogoId {
  return Boolean(value && value in LOGO_SRC);
}

/** Resolve profile header logo. Null/unknown falls back by background. */
export function resolveBrandLogo(
  brandLogo: string | null | undefined,
  darkBackground: boolean,
): { src: string; full: boolean } {
  if (isBrandLogoId(brandLogo)) {
    return {
      src: LOGO_SRC[brandLogo],
      full: brandLogo.startsWith("full_"),
    };
  }
  return {
    src: darkBackground ? BRAND.logo.full : BRAND.logo.fullOnLight,
    full: true,
  };
}

/** @deprecated Use BRAND.logo.icon */
export const logoMark = BRAND.logo.icon;

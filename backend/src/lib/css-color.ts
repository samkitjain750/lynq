const NAMED_COLORS: Record<string, string> = {
  black: "#000000",
  white: "#ffffff",
  silver: "#c0c0c0",
  gray: "#808080",
  grey: "#808080",
  navy: "#000080",
  blue: "#0000ff",
  red: "#ff0000",
  green: "#008000",
  gold: "#ffd700",
  maroon: "#800000",
  purple: "#800080",
  teal: "#008080",
  orange: "#ffa500",
  yellow: "#ffff00",
  cyan: "#00ffff",
  magenta: "#ff00ff",
  ivory: "#fffff0",
  beige: "#f5f5dc",
  coral: "#ff7f50",
  crimson: "#dc143c",
  indigo: "#4b0082",
  khaki: "#f0e68c",
  lavender: "#e6e6fa",
  lime: "#00ff00",
  olive: "#808000",
  pink: "#ffc0cb",
  plum: "#dda0dd",
  salmon: "#fa8072",
  tan: "#d2b48c",
  turquoise: "#40e0d0",
  violet: "#ee82ee",
};

export function normalizeCssColor(input: string | null | undefined): string | null {
  if (!input?.trim()) return null;
  const value = input.trim();

  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const raw = hex[1]!;
    if (raw.length === 3) {
      return `#${raw
        .split("")
        .map((c) => c + c)
        .join("")
        .toLowerCase()}`;
    }
    return `#${raw.toLowerCase()}`;
  }

  const rgb = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgb) {
    const r = Math.round(Number(rgb[1]));
    const g = Math.round(Number(rgb[2]));
    const b = Math.round(Number(rgb[3]));
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  }

  const named = NAMED_COLORS[value.toLowerCase()];
  if (named) return named;

  return null;
}

export function parseCssColorToRgb(input: string | null | undefined): { r: number; g: number; b: number } | null {
  const normalized = normalizeCssColor(input);
  if (!normalized) return null;
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

export function isCssColorDark(input: string | null | undefined): boolean {
  const rgb = parseCssColorToRgb(input);
  if (!rgb) return false;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance < 0.45;
}

export function isCssColorLight(input: string | null | undefined): boolean {
  const rgb = parseCssColorToRgb(input);
  if (!rgb) return false;
  return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000 > 160;
}

/** First color stop from a CSS gradient, including named colors. */
export function firstColorFromGradient(gradient: string | null | undefined): string | null {
  if (!gradient?.trim()) return null;
  const hexOrRgb = gradient.match(/#(?:[0-9a-f]{3}|[0-9a-f]{6})\b|rgba?\([^)]+\)/i);
  if (hexOrRgb) return normalizeCssColor(hexOrRgb[0]);

  const named = gradient.match(/\b(black|white|silver|gray|grey|navy|gold|maroon|ivory|beige)\b/i);
  if (named) return normalizeCssColor(named[0]);

  return null;
}

export function isThemeBackgroundDark(fields: {
  background_color?: string | null;
  background_gradient?: string | null;
}): boolean {
  const fromGradient = firstColorFromGradient(fields.background_gradient);
  if (fromGradient) return isCssColorDark(fromGradient);
  if (fields.background_color) return isCssColorDark(fields.background_color);
  return false;
}

export function contrastTextColor(background: string | null | undefined): string {
  return isCssColorDark(background) ? "#f8fafc" : "#0f172a";
}

export function contrastButtonTextColor(buttonColor: string | null | undefined): string {
  return isCssColorDark(buttonColor) || !isCssColorLight(buttonColor) ? "#ffffff" : "#0f172a";
}

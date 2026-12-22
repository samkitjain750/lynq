import type { CSSProperties } from "react";
import { resolveMediaUrl } from "@/lib/api";

const POSITION_RE = /^(\d{1,3}(?:\.\d+)?)%\s+(\d{1,3}(?:\.\d+)?)%$/;

export function parseBackgroundPosition(raw: string | null | undefined): { x: number; y: number } {
  if (!raw) return { x: 50, y: 50 };
  const match = raw.trim().match(POSITION_RE);
  if (!match) return { x: 50, y: 50 };
  return {
    x: Math.min(100, Math.max(0, Number(match[1]))),
    y: Math.min(100, Math.max(0, Number(match[2]))),
  };
}

export function formatBackgroundPosition(x: number, y: number): string {
  const nx = Math.min(100, Math.max(0, Math.round(x)));
  const ny = Math.min(100, Math.max(0, Math.round(y)));
  return `${nx}% ${ny}%`;
}

export function normalizeBackgroundPosition(raw: string | null | undefined): string {
  const { x, y } = parseBackgroundPosition(raw);
  return formatBackgroundPosition(x, y);
}

export function themeBackgroundStyle(theme: {
  background_color?: string | null;
  background_gradient?: string | null;
  background_image?: string | null;
  background_position?: string | null;
}): CSSProperties {
  const backgroundImage = resolveMediaUrl(theme.background_image ?? undefined);
  if (backgroundImage) {
    return {
      backgroundImage: `url(${backgroundImage})`,
      backgroundSize: "cover",
      backgroundPosition: normalizeBackgroundPosition(theme.background_position),
      backgroundRepeat: "no-repeat",
    };
  }
  if (theme.background_gradient) {
    return { background: theme.background_gradient };
  }
  return { background: theme.background_color ?? "#ffffff" };
}

function parseCssColor(input: string): { r: number; g: number; b: number } | null {
  const value = input.trim();
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const raw = hex[1];
    const full =
      raw.length === 3
        ? raw
            .split("")
            .map((c) => c + c)
            .join("")
        : raw;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  }
  const rgb = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]) };
  }
  const named: Record<string, string> = {
    black: "#000000",
    white: "#ffffff",
    silver: "#c0c0c0",
    gray: "#808080",
    grey: "#808080",
    navy: "#000080",
    gold: "#ffd700",
  };
  const normalized = named[value.toLowerCase()];
  if (normalized) return parseCssColor(normalized);
  return null;
}

function isLightColor(input: string): boolean {
  const color = parseCssColor(input);
  if (!color) return false;
  return (color.r * 299 + color.g * 587 + color.b * 114) / 1000 > 160;
}

function firstColorFromCss(value: string): string | null {
  const match = value.match(/#(?:[0-9a-f]{3}|[0-9a-f]{6})\b|rgba?\([^)]+\)/i);
  if (match) return match[0];
  const named = value.match(/\b(black|white|silver|gray|grey|navy|gold|maroon|ivory|beige)\b/i);
  return named?.[0] ?? null;
}

/** True when the profile shell needs a light/white logo (dark page background). */
export function isThemeBackgroundDark(theme: {
  background_color?: string | null;
  background_gradient?: string | null;
  background_image?: string | null;
  text_color?: string | null;
}): boolean {
  if (theme.background_image) {
    // Photo backgrounds vary — prefer white logo when text is already light.
    return theme.text_color ? isLightColor(theme.text_color) : true;
  }
  if (theme.background_gradient) {
    const first = firstColorFromCss(theme.background_gradient);
    if (first) return !isLightColor(first);
  }
  if (theme.background_color) {
    return !isLightColor(theme.background_color);
  }
  return theme.text_color ? isLightColor(theme.text_color) : false;
}

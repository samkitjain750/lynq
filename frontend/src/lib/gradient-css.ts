export type GradientConfig = {
  angle: number;
  colors: string[];
};

const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const MAX_COLORS = 8;

export function normalizeHex(color: string): string {
  const c = color.trim();
  if (!HEX_RE.test(c)) return c;
  if (c.length === 4) {
    return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`;
  }
  return c.slice(0, 7);
}

function defaultGradient(fallbackFrom = "#0f172a"): GradientConfig {
  return { angle: 180, colors: [fallbackFrom, "#334155"] };
}

export function parseLinearGradient(css: string | null | undefined, fallbackFrom = "#0f172a"): GradientConfig {
  const fallback = defaultGradient(fallbackFrom);
  if (!css?.trim()) return fallback;

  const linear = css.trim();
  const angleMatch = linear.match(/linear-gradient\(\s*(\d+(?:\.\d+)?)\s*deg/i);
  const angle = angleMatch ? Number(angleMatch[1]) : 180;

  const colorMatches = [...linear.matchAll(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))/gi)].map((m) => normalizeHex(m[1]));
  if (colorMatches.length >= 2) {
    return { angle, colors: colorMatches };
  }
  if (colorMatches.length === 1) {
    return { angle, colors: [colorMatches[0], fallback.colors[1]] };
  }
  return fallback;
}

export function buildLinearGradient({ angle, colors }: GradientConfig): string {
  const list = colors.filter(Boolean);
  if (list.length === 0) return buildLinearGradient(defaultGradient());
  if (list.length === 1) return `linear-gradient(${angle}deg, ${list[0]}, ${list[0]})`;
  if (list.length === 2) return `linear-gradient(${angle}deg, ${list[0]}, ${list[1]})`;

  const stops = list.map((color, i) => {
    const pct = Math.round((i / (list.length - 1)) * 100);
    return `${color} ${pct}%`;
  });
  return `linear-gradient(${angle}deg, ${stops.join(", ")})`;
}

export function addGradientColor(config: GradientConfig): GradientConfig {
  if (config.colors.length >= MAX_COLORS) return config;
  const last = config.colors[config.colors.length - 1] ?? "#6366f1";
  return { ...config, colors: [...config.colors, last] };
}

export function removeGradientColor(config: GradientConfig, index: number): GradientConfig {
  if (config.colors.length <= 2) return config;
  return { ...config, colors: config.colors.filter((_, i) => i !== index) };
}

export function updateGradientColor(config: GradientConfig, index: number, color: string): GradientConfig {
  const colors = [...config.colors];
  colors[index] = color;
  return { ...config, colors };
}

export const GRADIENT_DIRECTIONS: { label: string; angle: number }[] = [
  { label: "↓", angle: 180 },
  { label: "→", angle: 90 },
  { label: "↑", angle: 0 },
  { label: "←", angle: 270 },
  { label: "↘", angle: 135 },
  { label: "↗", angle: 45 },
];

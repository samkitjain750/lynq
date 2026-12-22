export type LogoRegion = {
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  image?: "front" | "back";
  confidence?: string;
};

/** Prefer brand marks over large decorative areas; front image first. */
export function rankLogoRegions(regions: LogoRegion[]): LogoRegion[] {
  const scored = regions.map((region) => {
    const area = region.width * region.height;
    let score = 0;
    if (region.image !== "back") score += 30;
    if (/logo|brand|mark|emblem/i.test(region.label ?? "")) score += 25;
    if (region.confidence === "high") score += 20;
    else if (region.confidence === "medium") score += 10;
    // Sweet spot: logo-sized, not entire card or tiny noise.
    if (area >= 0.015 && area <= 0.35) score += 15;
    if (area > 0.55) score -= 40;
    if (region.y < 0.55) score += 10;
    return { region, score };
  });

  return scored.sort((a, b) => b.score - a.score).map((s) => s.region);
}

export function dedupeLogoRegions(regions: LogoRegion[]): LogoRegion[] {
  const out: LogoRegion[] = [];
  for (const region of rankLogoRegions(regions)) {
    const overlap = out.some((existing) => {
      const cx = region.x + region.width / 2;
      const cy = region.y + region.height / 2;
      return (
        cx >= existing.x &&
        cx <= existing.x + existing.width &&
        cy >= existing.y &&
        cy <= existing.y + existing.height
      );
    });
    if (!overlap) out.push(region);
    if (out.length >= 4) break;
  }
  return out;
}

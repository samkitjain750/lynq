import * as cardDb from "../../db/card-scanner/index.js";
import { cropDefaultLogoCandidates, cropLogoRegion, upscaleLogo } from "./CardImageProcessingService.js";
import { dedupeLogoRegions, type LogoRegion } from "./logo-regions.js";

function resolveImageUrl(
  imageUrls: string[],
  sides: ("front" | "back")[],
  region: LogoRegion,
): string {
  const side = region.image === "back" ? "back" : "front";
  const idx = sides.indexOf(side);
  return imageUrls[idx >= 0 ? idx : 0] ?? imageUrls[0]!;
}

export async function extractLogos(
  scannedCardId: string,
  imageUrls: string[],
  sides: ("front" | "back")[],
  aiRegions: LogoRegion[],
) {
  const existing = await cardDb.listLogos(scannedCardId);
  if (existing.length > 0) return existing;

  const frontUrl = imageUrls[sides.indexOf("front")] ?? imageUrls[0]!;
  const ranked = dedupeLogoRegions(aiRegions);
  const regions =
    ranked.length > 0
      ? ranked
      : (await cropDefaultLogoCandidates(frontUrl)).map((c) => ({
          ...c.bbox,
          label: c.label,
          image: "front" as const,
        }));

  const logos = [];
  for (let i = 0; i < regions.length; i++) {
    const region = regions[i]!;
    const sourceUrl = resolveImageUrl(imageUrls, sides, region);
    const cropped = await cropLogoRegion(sourceUrl, region);
    const cleaned = await upscaleLogo(cropped);
    const logo = await cardDb.createExtractedLogo({
      scannedCardId,
      originalUrl: cropped,
      cleanedUrl: cleaned,
      bbox: { x: region.x, y: region.y, width: region.width, height: region.height },
      label: region.label ?? `Logo ${i + 1}`,
      isPrimary: i === 0,
    });
    logos.push(logo);
  }

  if (logos[0]) {
    await cardDb.selectLogo(scannedCardId, logos[0].id);
  }

  return logos;
}

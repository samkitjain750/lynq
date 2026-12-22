import fs from "fs";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";

const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";

function resolvePath(urlPath: string): string {
  const rel = urlPath.replace(/^\/uploads\//, "");
  return path.join(uploadDir, rel);
}

export function saveCardUpload(buffer: Buffer, ext = ".jpg"): string {
  const filename = `card-${crypto.randomUUID()}${ext}`;
  const full = path.join(uploadDir, filename);
  fs.writeFileSync(full, buffer);
  return `/uploads/${filename}`;
}

export async function processCardImage(sourceUrl: string): Promise<string> {
  const inputPath = resolvePath(sourceUrl);
  const filename = `card-proc-${crypto.randomUUID()}.jpg`;
  const outputPath = path.join(uploadDir, filename);

  await sharp(inputPath)
    .rotate()
    .normalize()
    .sharpen({ sigma: 1.2 })
    .modulate({ brightness: 1.05, saturation: 1.05 })
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(outputPath);

  return `/uploads/${filename}`;
}

export async function extractDominantColors(sourceUrl: string): Promise<{
  primary: string;
  secondary: string;
  accent: string;
}> {
  const inputPath = resolvePath(sourceUrl);
  const { dominant } = await sharp(inputPath)
    .resize(64, 64, { fit: "inside" })
    .stats();

  const r = Math.round(dominant.r);
  const g = Math.round(dominant.g);
  const b = Math.round(dominant.b);
  const primary = `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;

  const secondary = `#${[Math.min(255, r + 30), Math.min(255, g + 30), Math.min(255, b + 30)]
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;

  const accent = `#${[255 - r, 255 - g, 255 - b]
    .map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0"))
    .join("")}`;

  return { primary, secondary, accent };
}

export async function cropLogoRegion(
  sourceUrl: string,
  bbox: { x: number; y: number; width: number; height: number },
): Promise<string> {
  const inputPath = resolvePath(sourceUrl);
  const meta = await sharp(inputPath).metadata();
  const w = meta.width ?? 1;
  const h = meta.height ?? 1;

  const left = Math.max(0, Math.round(bbox.x * w));
  const top = Math.max(0, Math.round(bbox.y * h));
  const width = Math.min(w - left, Math.round(bbox.width * w));
  const height = Math.min(h - top, Math.round(bbox.height * h));

  const filename = `logo-${crypto.randomUUID()}.png`;
  const outputPath = path.join(uploadDir, filename);

  await sharp(inputPath)
    .extract({ left, top, width: Math.max(1, width), height: Math.max(1, height) })
    .png()
    .toFile(outputPath);

  return `/uploads/${filename}`;
}

export async function cropDefaultLogoCandidates(sourceUrl: string): Promise<
  { url: string; bbox: { x: number; y: number; width: number; height: number }; label: string }[]
> {
  const candidates = [
    { x: 0.05, y: 0.05, width: 0.35, height: 0.25, label: "Top-left logo" },
    { x: 0.55, y: 0.05, width: 0.35, height: 0.25, label: "Top-right logo" },
    { x: 0.05, y: 0.35, width: 0.3, height: 0.2, label: "Center-left mark" },
  ];

  const results = [];
  for (const c of candidates) {
    const url = await cropLogoRegion(sourceUrl, c);
    results.push({ url, bbox: { x: c.x, y: c.y, width: c.width, height: c.height }, label: c.label });
  }
  return results;
}

export async function getImageRawPixels(sourceUrl: string) {
  const inputPath = resolvePath(sourceUrl);
  const { data, info } = await sharp(inputPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
}

export async function upscaleLogo(sourceUrl: string): Promise<string> {
  const inputPath = resolvePath(sourceUrl);
  const meta = await sharp(inputPath).metadata();
  const minDim = Math.min(meta.width ?? 0, meta.height ?? 0);
  if (minDim >= 256) return sourceUrl;

  const filename = `logo-up-${crypto.randomUUID()}.png`;
  const outputPath = path.join(uploadDir, filename);
  let pipeline = sharp(inputPath);
  try {
    pipeline = pipeline.trim({ threshold: 12 });
  } catch {
    // trim can fail on uniform backgrounds — continue without it
  }
  await pipeline
    .resize({ width: 512, height: 512, fit: "inside", withoutEnlargement: false })
    .png()
    .toFile(outputPath);
  return `/uploads/${filename}`;
}

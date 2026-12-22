const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const ALLOWED_EXT = /\.(jpe?g|png)$/i;

export type CompressImageOptions = {
  /** Max long edge in pixels (default 1920 — good for wallpapers). */
  maxEdge?: number;
  /** JPEG quality 0–1 (default 0.82). */
  quality?: number;
  /** Output filename stem (default "image"). */
  filename?: string;
};

export function assertAllowedImageFile(file: File, maxBytes = MAX_BYTES): void {
  const typeOk = ALLOWED_TYPES.has(file.type.toLowerCase()) || ALLOWED_EXT.test(file.name);
  if (!typeOk) {
    throw new Error("Only PNG or JPG images are allowed");
  }
  if (file.size > maxBytes) {
    throw new Error("Image must be smaller than 5 MB");
  }
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image compression failed"))),
      type,
      quality,
    );
  });
}

function sampleHasAlpha(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    const data = ctx.getImageData(0, 0, Math.min(w, 64), Math.min(h, 64)).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return true;
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Validate + downscale/compress an image for fast loading.
 * Prefers JPEG unless the source needs transparency (then PNG).
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {},
): Promise<File> {
  assertAllowedImageFile(file);

  const maxEdge = options.maxEdge ?? 1920;
  const quality = options.quality ?? 0.82;
  const stem = options.filename ?? "image";

  const img = await loadImageFromFile(file);
  const { width, height } = img;
  if (!width || !height) throw new Error("Could not read image");

  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(img, 0, 0, w, h);

  const keepPng = file.type === "image/png" && sampleHasAlpha(ctx, w, h);
  const mime = keepPng ? "image/png" : "image/jpeg";
  const blob = await canvasToBlob(canvas, mime, keepPng ? undefined : quality);

  // If somehow larger, fall back to original (already validated ≤5MB).
  if (blob.size >= file.size && scale >= 1) {
    return file;
  }

  const ext = keepPng ? "png" : "jpg";
  return new File([blob], `${stem}.${ext}`, { type: mime, lastModified: Date.now() });
}

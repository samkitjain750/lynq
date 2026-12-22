/** Downscale logo data URLs so QR design snapshots stay under API body limits. */
const MAX_EDGE = 512;
const JPEG_QUALITY = 0.82;

export async function compressLogoDataUrl(src: string): Promise<string> {
  if (!src.startsWith("data:") && !src.startsWith("blob:") && !/^https?:/i.test(src)) {
    return src;
  }

  const img = await loadImage(src);
  const { width, height } = img;
  if (!width || !height) return src;

  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return src;
  ctx.drawImage(img, 0, 0, w, h);

  // Prefer PNG when source has alpha (logos); otherwise JPEG for size.
  const hasAlpha = await sampleHasAlpha(ctx, w, h);
  const out = hasAlpha
    ? canvas.toDataURL("image/png")
    : canvas.toDataURL("image/jpeg", JPEG_QUALITY);

  // Keep original if somehow larger (e.g. tiny PNG icon).
  return out.length < src.length ? out : scale < 1 ? out : src;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load logo image"));
    img.src = src;
  });
}

function sampleHasAlpha(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    const data = ctx.getImageData(0, 0, Math.min(w, 64), Math.min(h, 64)).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return true;
    }
  } catch {
    return true;
  }
  return false;
}

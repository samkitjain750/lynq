import QRCodeStyling from "qr-code-styling";
import type { QrStudioState } from "../types";
import { buildQrOptions } from "./build-options";
import { polishQrSvg } from "./polish-svg";

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load QR image"));
    img.src = url;
  });
}

/** Build a polished SVG QR in an off-DOM host (SVG-first, always). */
export async function renderPolishedSvg(
  state: QrStudioState,
  size: number,
  dataOverride?: string,
): Promise<{ host: HTMLDivElement; svg: SVGSVGElement; qr: QRCodeStyling }> {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-99999px;top:0;width:0;height:0;overflow:hidden;";
  document.body.appendChild(host);

  const options = buildQrOptions(state, size, "svg", dataOverride);
  const qr = new QRCodeStyling(options);
  qr.append(host);
  // Drawing is async (esp. with logos) — wait before polishing clip paths
  await (qr as unknown as { _svgDrawingPromise?: Promise<void> })._svgDrawingPromise;

  const svg = host.querySelector("svg");
  if (!svg) {
    host.remove();
    throw new Error("QR SVG failed to render");
  }

  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  polishQrSvg(svg, state);

  return { host, svg, qr };
}

export function disposeRenderHost(host: HTMLDivElement) {
  host.remove();
}

/** Rasterize a polished SVG to PNG at the given pixel size. */
export async function svgToPngBlob(svg: SVGSVGElement, size: number): Promise<Blob> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(size));
  clone.setAttribute("height", String(size));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));

  try {
    const img = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, size, size);

    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))), "image/png"),
    );
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Serialize polished SVG for download. */
export function svgToBlob(svg: SVGSVGElement): Blob {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const xml = new XMLSerializer().serializeToString(clone);
  return new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
}

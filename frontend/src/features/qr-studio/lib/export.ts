import type { ExportFormat, QrStudioState, Resolution } from "../types";
import { disposeRenderHost, renderPolishedSvg, svgToBlob, svgToPngBlob } from "./render-qr";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function buildSimplePdf(jpeg: Uint8Array, sizePx: number): Promise<Blob> {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let pos = 0;
  const offsets: number[] = [];

  const w = (data: string | Uint8Array) => {
    const u = typeof data === "string" ? enc.encode(data) : data;
    chunks.push(u);
    pos += u.length;
  };

  w("%PDF-1.4\n");

  const obj = (id: number, body: string, stream?: Uint8Array) => {
    offsets[id] = pos;
    if (stream) {
      w(`${id} 0 obj\n${body}\nstream\n`);
      w(stream);
      w("\nendstream\nendobj\n");
    } else {
      w(`${id} 0 obj\n${body}\nendobj\n`);
    }
  };

  const content = `q ${sizePx} 0 0 ${sizePx} 0 0 cm /Im0 Do Q`;

  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${sizePx} ${sizePx}] /Contents 4 0 R /Resources << /XObject << /Im0 5 0 R >> >> >>`,
  );
  obj(4, `<< /Length ${content.length} >>`, enc.encode(content));
  obj(
    5,
    `<< /Type /XObject /Subtype /Image /Width ${sizePx} /Height ${sizePx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,
    jpeg,
  );

  const xrefPos = pos;
  w(`xref\n0 6\n`);
  w(`0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    w(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  w(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return new Blob([out], { type: "application/pdf" });
}

export async function exportQr(
  state: QrStudioState,
  format: ExportFormat,
  resolution: Resolution,
  opts?: { transparent?: boolean; includeLogo?: boolean; dataOverride?: string },
): Promise<void> {
  const exportState: QrStudioState = {
    ...state,
    bgTransparent: opts?.transparent ?? state.bgTransparent,
    logoDataUrl: opts?.includeLogo === false ? null : state.logoDataUrl,
    resolution,
  };

  // Always SVG-first so polish (module scale, eyes, quiet zone) matches the live preview.
  const { host, svg } = await renderPolishedSvg(
    exportState,
    resolution,
    opts?.dataOverride,
  );

  try {
    if (format === "svg") {
      downloadBlob(svgToBlob(svg), "lynq-qr.svg");
      return;
    }

    const png = await svgToPngBlob(svg, resolution);

    if (format === "png") {
      downloadBlob(png, "lynq-qr.png");
      return;
    }

    if (format === "pdf") {
      const bitmap = await createImageBitmap(png);
      const canvas = document.createElement("canvas");
      canvas.width = resolution;
      canvas.height = resolution;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = exportState.bgTransparent ? "#ffffff" : exportState.bgColor;
      ctx.fillRect(0, 0, resolution, resolution);
      ctx.drawImage(bitmap, 0, 0, resolution, resolution);
      const jpegBlob = await new Promise<Blob>((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error("jpeg failed"))), "image/jpeg", 0.94),
      );
      const jpeg = new Uint8Array(await jpegBlob.arrayBuffer());
      downloadBlob(await buildSimplePdf(jpeg, resolution), "lynq-qr.pdf");
    }
  } finally {
    disposeRenderHost(host);
  }
}

/** Render a polished PNG data URL (for My QR codes thumbnails / re-download). */
export async function renderQrPngDataUrl(
  state: QrStudioState,
  size: number,
  dataOverride?: string,
): Promise<string> {
  const { host, svg } = await renderPolishedSvg(state, size, dataOverride);
  try {
    const png = await svgToPngBlob(svg, size);
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Failed to read PNG"));
      reader.readAsDataURL(png);
    });
  } finally {
    disposeRenderHost(host);
  }
}

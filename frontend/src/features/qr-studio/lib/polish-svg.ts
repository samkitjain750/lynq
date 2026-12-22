import type { DotStyleId, EyeBallStyleId, EyeFrameStyleId, QrStudioState } from "../types";
import { leafOutlinePath, restyleEyes } from "./restyle-eyes";

/** Module fill as a fraction of the grid cell — leaves air between dots like QRCode Monkey. */
const BODY_SCALE: Record<DotStyleId, number> = {
  square: 0.84,
  rounded: 0.8,
  "extra-rounded": 0.78,
  dots: 0.7,
  classy: 0.8,
  "classy-rounded": 0.78,
  diamond: 0.78,
  leaf: 0.8,
};

function scaleTowardCenter(el: Element, scale: number) {
  if (!(el instanceof SVGElement) || scale >= 0.999) return;

  const tag = el.tagName.toLowerCase();

  if (tag === "circle") {
    const r = parseFloat(el.getAttribute("r") || "0");
    if (r > 0) el.setAttribute("r", String(r * scale));
    return;
  }

  if (tag === "rect") {
    const x = parseFloat(el.getAttribute("x") || "0");
    const y = parseFloat(el.getAttribute("y") || "0");
    const w = parseFloat(el.getAttribute("width") || "0");
    const h = parseFloat(el.getAttribute("height") || "0");
    if (w <= 0 || h <= 0) return;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const nw = w * scale;
    const nh = h * scale;
    el.setAttribute("x", String(cx - nw / 2));
    el.setAttribute("y", String(cy - nh / 2));
    el.setAttribute("width", String(nw));
    el.setAttribute("height", String(nh));
    return;
  }

  try {
    const box = (el as SVGGraphicsElement).getBBox();
    if (!box.width || !box.height) return;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const prev = el.getAttribute("transform") || "";
    el.setAttribute(
      "transform",
      `translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})${prev ? ` ${prev}` : ""}`,
    );
  } catch {
    /* getBBox can fail if element is not rendered */
  }
}

function scaleClipPathChildren(svg: SVGSVGElement, idPrefix: string, scale: number) {
  const nodes = svg.querySelectorAll(`clipPath[id^="${idPrefix}"] > *`);
  nodes.forEach((el) => scaleTowardCenter(el, scale));
}

function parseLen(v: string | null): number {
  if (!v) return 0;
  return parseFloat(v.replace("px", "")) || 0;
}

function elementCenter(el: Element): { cx: number; cy: number } | null {
  const tag = el.tagName.toLowerCase();
  if (tag === "circle") {
    return {
      cx: parseLen(el.getAttribute("cx")),
      cy: parseLen(el.getAttribute("cy")),
    };
  }
  if (tag === "rect") {
    const x = parseLen(el.getAttribute("x"));
    const y = parseLen(el.getAttribute("y"));
    const w = parseLen(el.getAttribute("width"));
    const h = parseLen(el.getAttribute("height"));
    return { cx: x + w / 2, cy: y + h / 2 };
  }
  try {
    const box = (el as SVGGraphicsElement).getBBox();
    return { cx: box.x + box.width / 2, cy: box.y + box.height / 2 };
  } catch {
    return null;
  }
}

function hexagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(`${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`);
  }
  return pts.join(" ");
}

function shapePath(
  shape: QrStudioState["logoShape"],
  cx: number,
  cy: number,
  r: number,
): { tag: "circle" | "rect" | "polygon"; attrs: Record<string, string> } {
  if (shape === "circle") {
    return { tag: "circle", attrs: { cx: String(cx), cy: String(cy), r: String(r) } };
  }
  if (shape === "hexagon") {
    return { tag: "polygon", attrs: { points: hexagonPoints(cx, cy, r) } };
  }
  if (shape === "rounded") {
    const s = r * 2;
    return {
      tag: "rect",
      attrs: {
        x: String(cx - r),
        y: String(cy - r),
        width: String(s),
        height: String(s),
        rx: String(r * 0.28),
      },
    };
  }
  const s = r * 2;
  return {
    tag: "rect",
    attrs: {
      x: String(cx - r),
      y: String(cy - r),
      width: String(s),
      height: String(s),
      rx: "0",
    },
  };
}

function clearModulesUnderLogo(svg: SVGSVGElement, cx: number, cy: number, clearR: number) {
  svg.querySelectorAll('clipPath[id^="clip-path-dot-color-"] > *').forEach((el) => {
    const c = elementCenter(el);
    if (!c) return;
    const dx = c.cx - cx;
    const dy = c.cy - cy;
    if (dx * dx + dy * dy <= clearR * clearR) el.remove();
  });
}

/** Morph body modules into diamond shapes for the diamond body style. */
function morphBodyToDiamonds(svg: SVGSVGElement) {
  const ns = "http://www.w3.org/2000/svg";
  svg.querySelectorAll('clipPath[id^="clip-path-dot-color-"] > *').forEach((node) => {
    const parent = node.parentNode;
    if (!parent) return;
    let cx = 0;
    let cy = 0;
    let half = 0;
    try {
      const box = (node as SVGGraphicsElement).getBBox();
      cx = box.x + box.width / 2;
      cy = box.y + box.height / 2;
      half = Math.min(box.width, box.height) / 2;
    } catch {
      return;
    }
    if (half <= 0) return;
    const diamond = document.createElementNS(ns, "path");
    diamond.setAttribute(
      "d",
      `M${cx} ${cy - half}L${cx + half} ${cy}L${cx} ${cy + half}L${cx - half} ${cy}Z`,
    );
    parent.replaceChild(diamond, node);
  });
}

/**
 * Leaf module: opposite corners rounded (TL + BR), other two sharp —
 * matches the classic QR “leaf” body style.
 */
function morphBodyToLeaves(svg: SVGSVGElement) {
  const ns = "http://www.w3.org/2000/svg";
  svg.querySelectorAll('clipPath[id^="clip-path-dot-color-"] > *').forEach((node) => {
    const parent = node.parentNode;
    if (!parent) return;
    let x = 0;
    let y = 0;
    let w = 0;
    let h = 0;
    try {
      const box = (node as SVGGraphicsElement).getBBox();
      x = box.x;
      y = box.y;
      w = box.width;
      h = box.height;
    } catch {
      return;
    }
    if (w <= 0 || h <= 0) return;
    const leaf = document.createElementNS(ns, "path");
    leaf.setAttribute("d", leafOutlinePath(x, y, w, h));
    parent.replaceChild(leaf, node);
  });
}

function embedLogo(svg: SVGSVGElement, state: QrStudioState) {
  const img = svg.querySelector("image");
  if (!img || !state.logoDataUrl) return;

  const x = parseLen(img.getAttribute("x"));
  const y = parseLen(img.getAttribute("y"));
  const w = parseLen(img.getAttribute("width"));
  const h = parseLen(img.getAttribute("height"));
  if (w <= 0 || h <= 0) return;

  const cx = x + w / 2;
  const cy = y + h / 2;
  const half = Math.max(w, h) / 2;

  const padBoost = Math.max(2, half * 0.12);
  const clearR = half + padBoost;
  clearModulesUnderLogo(svg, cx, cy, clearR);

  const shape = state.logoShape;
  const plateR = half + Math.max(1, half * 0.06);
  const ns = "http://www.w3.org/2000/svg";
  const parent = img.parentNode;
  if (!parent) return;

  if (shape !== "none") {
    const plate = shapePath(shape, cx, cy, plateR);
    const plateEl = document.createElementNS(ns, plate.tag);
    Object.entries(plate.attrs).forEach(([k, v]) => plateEl.setAttribute(k, v));
    plateEl.setAttribute("fill", state.bgTransparent ? "#FFFFFF" : state.bgColor || "#FFFFFF");
    parent.insertBefore(plateEl, img);

    const ring = shapePath(shape, cx, cy, plateR);
    const ringEl = document.createElementNS(ns, ring.tag);
    Object.entries(ring.attrs).forEach(([k, v]) => ringEl.setAttribute(k, v));
    ringEl.setAttribute("fill", "none");
    ringEl.setAttribute("stroke", "rgba(8,48,96,0.08)");
    ringEl.setAttribute("stroke-width", String(Math.max(1, half * 0.04)));
    parent.insertBefore(ringEl, img);

    const defs =
      svg.querySelector("defs") || svg.insertBefore(document.createElementNS(ns, "defs"), svg.firstChild);
    const clipId = `lynq-logo-clip-${Math.random().toString(36).slice(2, 9)}`;
    const clip = document.createElementNS(ns, "clipPath");
    clip.setAttribute("id", clipId);
    const clipShape = shapePath(shape, cx, cy, half);
    const clipEl = document.createElementNS(ns, clipShape.tag);
    Object.entries(clipShape.attrs).forEach(([k, v]) => clipEl.setAttribute(k, v));
    clip.appendChild(clipEl);
    defs.appendChild(clip);
    img.setAttribute("clip-path", `url(#${clipId})`);
  } else {
    const pad = document.createElementNS(ns, "rect");
    pad.setAttribute("x", String(x - padBoost * 0.5));
    pad.setAttribute("y", String(y - padBoost * 0.5));
    pad.setAttribute("width", String(w + padBoost));
    pad.setAttribute("height", String(h + padBoost));
    pad.setAttribute("rx", "2");
    pad.setAttribute("fill", state.bgTransparent ? "#FFFFFF" : state.bgColor || "#FFFFFF");
    parent.insertBefore(pad, img);
  }

  parent.appendChild(img);
}

/**
 * Post-process qr-code-styling SVG: module scale, custom eyes, logo embed.
 */
export function polishQrSvg(svg: SVGSVGElement, state: QrStudioState) {
  const bodyScale = BODY_SCALE[state.bodyStyle] ?? 0.76;

  scaleClipPathChildren(svg, "clip-path-dot-color-", bodyScale);

  if (state.bodyStyle === "diamond") {
    morphBodyToDiamonds(svg);
  }
  if (state.bodyStyle === "leaf") {
    morphBodyToLeaves(svg);
  }

  // Always redraw eyes — library only supports a few corner shapes natively
  restyleEyes(svg, state.eyeFrame, state.eyeBall);

  embedLogo(svg, state);

  svg.setAttribute("shape-rendering", "geometricPrecision");
  svg.style.shapeRendering = "geometricPrecision";
}

export type { DotStyleId, EyeBallStyleId, EyeFrameStyleId };

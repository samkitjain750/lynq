import type { EyeBallStyleId, EyeFrameStyleId } from "../types";

const NS = "http://www.w3.org/2000/svg";

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

function ringFromPaths(outerD: string, innerD: string): SVGPathElement {
  return el("path", {
    "clip-rule": "evenodd",
    d: `${outerD}${innerD}`,
  });
}

/** Square frame ring */
function squareFrame(cx: number, cy: number, size: number, stroke: number) {
  const o = size / 2;
  const i = o - stroke;
  return ringFromPaths(
    `M${cx - o} ${cy - o}h${size}v${size}h${-size}z`,
    `M${cx - i} ${cy - i}h${2 * i}v${2 * i}h${-2 * i}z`,
  );
}

/** Rounded / soft / modern rounded-rect rings */
function roundedFrame(cx: number, cy: number, size: number, stroke: number, rx: number) {
  const o = size / 2;
  const i = o - stroke;
  const orx = Math.min(rx, o);
  const irx = Math.min(rx * 0.7, i);
  const outer = roundedRectPath(cx - o, cy - o, size, size, orx);
  const inner = roundedRectPath(cx - i, cy - i, 2 * i, 2 * i, irx);
  return ringFromPaths(outer, inner);
}

function roundedRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2);
  return [
    `M${x + rr} ${y}`,
    `H${x + w - rr}`,
    `A${rr} ${rr} 0 0 1 ${x + w} ${y + rr}`,
    `V${y + h - rr}`,
    `A${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h}`,
    `H${x + rr}`,
    `A${rr} ${rr} 0 0 1 ${x} ${y + h - rr}`,
    `V${y + rr}`,
    `A${rr} ${rr} 0 0 1 ${x + rr} ${y}`,
    "Z",
  ].join("");
}

function circleFrame(cx: number, cy: number, size: number, stroke: number) {
  const o = size / 2;
  const i = o - stroke;
  return ringFromPaths(
    `M${cx} ${cy - o}A${o} ${o} 0 1 0 ${cx + 0.01} ${cy - o}Z`,
    `M${cx} ${cy - i}A${i} ${i} 0 1 1 ${cx - 0.01} ${cy - i}Z`,
  );
}

function diamondFrame(cx: number, cy: number, size: number, stroke: number) {
  const o = size / 2;
  const i = o - stroke * 1.1;
  const outer = `M${cx} ${cy - o}L${cx + o} ${cy}L${cx} ${cy + o}L${cx - o} ${cy}Z`;
  const inner = `M${cx} ${cy - i}L${cx + i} ${cy}L${cx} ${cy + i}L${cx - i} ${cy}Z`;
  return ringFromPaths(outer, inner);
}

/**
 * Geometric leaf outline: TL + BR rounded, TR + BL sharp.
 * Shared by body modules, eye frames, and eye balls.
 */
export function leafOutlinePath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(w, h) * 0.48;
  return [
    `M${x + r} ${y}`,
    `H${x + w}`,
    `V${y + h - r}`,
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
    `H${x}`,
    `V${y + r}`,
    `A${r} ${r} 0 0 1 ${x + r} ${y}`,
    "Z",
  ].join("");
}

/** Leaf frame ring (hollow finder) */
function leafFrame(cx: number, cy: number, size: number, stroke: number) {
  const o = size / 2;
  const i = Math.max(o - stroke, o * 0.35);
  const outer = leafOutlinePath(cx - o, cy - o, size, size);
  const inner = leafOutlinePath(cx - i, cy - i, 2 * i, 2 * i);
  return ringFromPaths(outer, inner);
}

/** Classy — square outer with cut corners */
function classyFrame(cx: number, cy: number, size: number, stroke: number) {
  const o = size / 2;
  const i = o - stroke;
  const c = o * 0.28;
  const outer = `M${cx - o + c} ${cy - o}H${cx + o - c}L${cx + o} ${cy - o + c}V${cy + o - c}L${cx + o - c} ${cy + o}H${cx - o + c}L${cx - o} ${cy + o - c}V${cy - o + c}Z`;
  const ic = i * 0.28;
  const inner = `M${cx - i + ic} ${cy - i}H${cx + i - ic}L${cx + i} ${cy - i + ic}V${cy + i - ic}L${cx + i - ic} ${cy + i}H${cx - i + ic}L${cx - i} ${cy + i - ic}V${cy - i + ic}Z`;
  return ringFromPaths(outer, inner);
}

export function makeEyeFrame(
  style: EyeFrameStyleId,
  cx: number,
  cy: number,
  size: number,
): SVGElement {
  const stroke = size / 7;
  switch (style) {
    case "square":
      return squareFrame(cx, cy, size, stroke);
    case "rounded":
      return roundedFrame(cx, cy, size, stroke, size * 0.18);
    case "soft":
      return roundedFrame(cx, cy, size, stroke, size * 0.32);
    case "modern":
      return roundedFrame(cx, cy, size, stroke, size * 0.42);
    case "circle":
      return circleFrame(cx, cy, size, stroke);
    case "diamond":
      return diamondFrame(cx, cy, size, stroke);
    case "leaf":
      return leafFrame(cx, cy, size, stroke);
    case "classy":
      return classyFrame(cx, cy, size, stroke);
    default:
      return roundedFrame(cx, cy, size, stroke, size * 0.28);
  }
}

export function makeEyeBall(
  style: EyeBallStyleId,
  cx: number,
  cy: number,
  size: number,
): SVGElement {
  const s = size * 0.92; // slight breathing room inside frame
  const half = s / 2;
  switch (style) {
    case "square":
      return el("rect", { x: cx - half, y: cy - half, width: s, height: s });
    case "rounded":
      return el("rect", {
        x: cx - half,
        y: cy - half,
        width: s,
        height: s,
        rx: s * 0.22,
      });
    case "soft":
      return el("rect", {
        x: cx - half,
        y: cy - half,
        width: s,
        height: s,
        rx: s * 0.38,
      });
    case "diamond": {
      const d = half;
      return el("path", {
        d: `M${cx} ${cy - d}L${cx + d} ${cy}L${cx} ${cy + d}L${cx - d} ${cy}Z`,
      });
    }
    case "leaf": {
      return el("path", {
        d: leafOutlinePath(cx - half, cy - half, s, s),
      });
    }
    case "classy": {
      const c = half * 0.35;
      return el("path", {
        d: `M${cx - half + c} ${cy - half}H${cx + half - c}L${cx + half} ${cy - half + c}V${cy + half - c}L${cx + half - c} ${cy + half}H${cx - half + c}L${cx - half} ${cy + half - c}V${cy - half + c}Z`,
      });
    }
    case "dot":
    default:
      return el("circle", { cx, cy, r: half });
  }
}

function clipBBox(clip: Element): { cx: number; cy: number; size: number } | null {
  const child = clip.firstElementChild as SVGGraphicsElement | null;
  if (!child) return null;
  try {
    const box = child.getBBox();
    if (!box.width || !box.height) return null;
    return {
      cx: box.x + box.width / 2,
      cy: box.y + box.height / 2,
      size: Math.max(box.width, box.height),
    };
  } catch {
    return null;
  }
}

/**
 * Replace library corner drawings with accurate LYNQ eye styles.
 * qr-code-styling only supports square / circle / extra-rounded frames and square / circle balls.
 */
export function restyleEyes(
  svg: SVGSVGElement,
  eyeFrame: EyeFrameStyleId,
  eyeBall: EyeBallStyleId,
) {
  const frameClips = Array.from(
    svg.querySelectorAll('clipPath[id^="clip-path-corners-square-color-"]'),
  );
  const ballClips = Array.from(
    svg.querySelectorAll('clipPath[id^="clip-path-corners-dot-color-"]'),
  );

  frameClips.forEach((clip) => {
    const box = clipBBox(clip);
    if (!box) return;
    while (clip.firstChild) clip.removeChild(clip.firstChild);
    clip.appendChild(makeEyeFrame(eyeFrame, box.cx, box.cy, box.size));
  });

  ballClips.forEach((clip) => {
    const box = clipBBox(clip);
    if (!box) return;
    while (clip.firstChild) clip.removeChild(clip.firstChild);
    clip.appendChild(makeEyeBall(eyeBall, box.cx, box.cy, box.size));
  });
}

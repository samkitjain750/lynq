import type { CornerDotType, CornerSquareType, DotType, DrawType, Gradient, Options } from "qr-code-styling";
import type {
  ColorMode,
  DotStyleId,
  EyeBallStyleId,
  EyeFrameStyleId,
  QrStudioState,
} from "../types";
import { buildQrPayload } from "./content-payload";

const DOT_MAP: Record<DotStyleId, DotType> = {
  square: "square",
  rounded: "rounded",
  "extra-rounded": "extra-rounded",
  dots: "dots",
  classy: "classy",
  "classy-rounded": "classy-rounded",
  diamond: "square", // morphed to diamonds in polish
  leaf: "square", // morphed to leaf modules in polish
};

/** Closest native type — polish redraws accurate custom eyes afterward. */
const FRAME_MAP: Record<EyeFrameStyleId, CornerSquareType> = {
  square: "square",
  rounded: "square",
  soft: "extra-rounded",
  circle: "dot",
  diamond: "square",
  leaf: "extra-rounded",
  modern: "extra-rounded",
  classy: "square",
};

const BALL_MAP: Record<EyeBallStyleId, CornerDotType> = {
  square: "square",
  dot: "dot",
  rounded: "square",
  soft: "square",
  diamond: "square",
  leaf: "dot",
  classy: "square",
};

/** Mid-range module count for studio QRs (URL / scan link + ECC H + logo).
 * Using a short-URL estimate (~33) made quiet zones look huge on real designs. */
const TYPICAL_MODULES = 49;

function buildGradient(mode: ColorMode, c1: string, c2: string): Gradient | undefined {
  if (mode === "solid") return undefined;
  return {
    type: "linear",
    rotation: Math.PI / 4,
    colorStops: [
      { offset: 0, color: c1 },
      { offset: 1, color: c2 },
    ],
  };
}

function colorOpts(mode: ColorMode, c1: string, c2: string) {
  const gradient = buildGradient(mode, c1, c2);
  if (mode !== "solid" && gradient) return { gradient };
  return { color: c1 };
}

/** Quiet zone in pixels for ~`quietModules` modules on each side (QR spec recommends 4). */
export function quietZonePx(size: number, quietModules: number): number {
  const m = Math.max(2, Math.min(6, quietModules));
  return Math.max(6, Math.round((size * m) / (TYPICAL_MODULES + 2 * m)));
}

/** Logo padding in canvas px — 0 allowed; scales with export size from a 280px design base. */
export function logoPaddingPx(size: number, logoMargin: number): number {
  if (logoMargin <= 0) return 0;
  return Math.max(1, Math.round(logoMargin * (size / 280)));
}

export function buildQrOptions(
  state: QrStudioState,
  size: number,
  drawType: DrawType = "svg",
  dataOverride?: string,
): Options {
  const data =
    dataOverride?.trim() ||
    buildQrPayload(state.contentType, state.fields) ||
    "https://ly-nq.it";
  // Logo always forces ECC H so the reserved center stays scannable
  const level = state.logoDataUrl ? "H" : state.errorCorrection;
  const quietZone = quietZonePx(size, state.margin);
  const fill = colorOpts(state.fgMode, state.fgColor, state.fgColor2);
  const logoPad = logoPaddingPx(size, state.logoMargin);
  // Slightly inflate imageSize so the library reserves enough modules under the plate
  const imageSize = Math.min(0.4, Math.max(0.1, state.logoSize * 1.08));

  const options: Options = {
    width: size,
    height: size,
    type: drawType,
    shape: "square",
    data,
    margin: quietZone,
    qrOptions: {
      errorCorrectionLevel: level,
      mode: "Byte",
      typeNumber: 0,
    },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize,
      margin: logoPad,
      crossOrigin: "anonymous",
      saveAsBlob: true,
    },
    dotsOptions: {
      type: DOT_MAP[state.bodyStyle] ?? "rounded",
      roundSize: true,
      ...fill,
    },
    cornersSquareOptions: {
      type: FRAME_MAP[state.eyeFrame] ?? "extra-rounded",
      ...fill,
    },
    cornersDotOptions: {
      type: BALL_MAP[state.eyeBall] ?? "dot",
      ...fill,
    },
    backgroundOptions: {
      color: state.bgTransparent ? "transparent" : state.bgColor || "#FFFFFF",
    },
  };

  if (state.logoDataUrl) {
    options.image = state.logoDataUrl;
    // Always clear modules under the logo — never stamp on top of dots
    options.imageOptions = {
      ...options.imageOptions!,
      hideBackgroundDots: true,
    };
  }

  return options;
}

export const BODY_STYLES: { id: DotStyleId; label: string }[] = [
  { id: "square", label: "Classic" },
  { id: "dots", label: "Dots" },
  { id: "rounded", label: "Rounded" },
  { id: "extra-rounded", label: "Soft" },
  { id: "classy", label: "Classy" },
  { id: "classy-rounded", label: "Fluid" },
  { id: "diamond", label: "Diamond" },
  { id: "leaf", label: "Leaf" },
];

export const EYE_FRAMES: { id: EyeFrameStyleId; label: string }[] = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "soft", label: "Soft" },
  { id: "circle", label: "Circle" },
  { id: "diamond", label: "Diamond" },
  { id: "leaf", label: "Leaf" },
  { id: "modern", label: "Modern" },
  { id: "classy", label: "Classy" },
];

export const EYE_BALLS: { id: EyeBallStyleId; label: string }[] = [
  { id: "square", label: "Square" },
  { id: "dot", label: "Dot" },
  { id: "rounded", label: "Rounded" },
  { id: "soft", label: "Soft" },
  { id: "diamond", label: "Diamond" },
  { id: "leaf", label: "Leaf" },
  { id: "classy", label: "Classy" },
];

export const LOGO_SHAPES: { id: import("../types").LogoShape; label: string }[] = [
  { id: "circle", label: "Circle" },
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "hexagon", label: "Hexagon" },
  { id: "none", label: "None" },
];

export const LOGO_PADDING_PRESETS = [0, 4, 8, 12, 16] as const;

import type { PresetId, QrStudioState } from "../types";
import { DEFAULT_QR_STATE } from "../types";

type PresetPatch = Partial<QrStudioState>;

const PRESETS: Record<PresetId, PresetPatch> = {
  minimal: {
    fgMode: "solid",
    fgColor: "#111827",
    bgColor: "#FFFFFF",
    bgTransparent: false,
    bodyStyle: "square",
    eyeFrame: "square",
    eyeBall: "square",
  },
  modern: {
    fgMode: "solid",
    fgColor: "#173E78",
    bgColor: "#FFFFFF",
    bodyStyle: "extra-rounded",
    eyeFrame: "soft",
    eyeBall: "rounded",
  },
  luxury: {
    fgMode: "linear",
    fgColor: "#173E78",
    fgColor2: "#DEBB00",
    bgColor: "#FFFCF5",
    bodyStyle: "classy-rounded",
    eyeFrame: "soft",
    eyeBall: "dot",
  },
  corporate: {
    fgMode: "solid",
    fgColor: "#0F3C7A",
    bgColor: "#FFFFFF",
    bodyStyle: "rounded",
    eyeFrame: "rounded",
    eyeBall: "square",
  },
  restaurant: {
    fgMode: "solid",
    fgColor: "#7C2D12",
    bgColor: "#FFF7ED",
    bodyStyle: "dots",
    eyeFrame: "rounded",
    eyeBall: "dot",
  },
  retail: {
    fgMode: "solid",
    fgColor: "#0F172A",
    bgColor: "#FFFFFF",
    bodyStyle: "classy",
    eyeFrame: "circle",
    eyeBall: "dot",
  },
  "house-of-print": {
    fgMode: "solid",
    fgColor: "#173E78",
    fgColor2: "#DEBB00",
    bgColor: "#FFFFFF",
    bodyStyle: "extra-rounded",
    eyeFrame: "soft",
    eyeBall: "dot",
  },
};

export const PRESET_LIST: { id: PresetId; label: string; swatch: [string, string] }[] = [
  { id: "house-of-print", label: "House of Print", swatch: ["#173E78", "#DEBB00"] },
  { id: "minimal", label: "Minimal", swatch: ["#111827", "#FFFFFF"] },
  { id: "modern", label: "Modern", swatch: ["#173E78", "#FFFFFF"] },
  { id: "luxury", label: "Luxury", swatch: ["#173E78", "#DEBB00"] },
  { id: "corporate", label: "Corporate", swatch: ["#0F3C7A", "#E8EEF5"] },
  { id: "restaurant", label: "Restaurant", swatch: ["#7C2D12", "#FFF7ED"] },
  { id: "retail", label: "Retail", swatch: ["#0F172A", "#FFFFFF"] },
];

export function applyPreset(id: PresetId): QrStudioState {
  return {
    ...DEFAULT_QR_STATE,
    fields: { ...DEFAULT_QR_STATE.fields },
    ...PRESETS[id],
    preset: id,
    styleCombo: null,
  };
}

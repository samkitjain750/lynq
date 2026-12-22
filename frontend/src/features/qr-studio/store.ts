import { create } from "zustand";
import type {
  DotStyleId,
  EyeBallStyleId,
  EyeFrameStyleId,
  LogoShape,
  PresetId,
  QrContentFields,
  QrContentType,
  QrStudioState,
  Resolution,
} from "./types";
import { DEFAULT_QR_STATE } from "./types";
import { applyPreset } from "./lib/presets";

type QrStudioStore = QrStudioState & {
  setContentType: (type: QrContentType) => void;
  setIsDynamic: (v: boolean) => void;
  patchFields: (patch: Partial<QrContentFields>) => void;
  setFgMode: (mode: QrStudioState["fgMode"]) => void;
  setFgColor: (c: string) => void;
  setFgColor2: (c: string) => void;
  setBgColor: (c: string) => void;
  setBgTransparent: (v: boolean) => void;
  setBodyStyle: (s: DotStyleId) => void;
  setEyeFrame: (s: EyeFrameStyleId) => void;
  setEyeBall: (s: EyeBallStyleId) => void;
  setLogo: (dataUrl: string | null) => void;
  setLogoSize: (n: number) => void;
  setLogoMargin: (n: number) => void;
  setLogoShape: (s: LogoShape) => void;
  setResolution: (r: Resolution) => void;
  applyTemplate: (id: PresetId) => void;
  reset: () => void;
};

export const useQrStudioStore = create<QrStudioStore>((set) => ({
  ...DEFAULT_QR_STATE,
  fields: { ...DEFAULT_QR_STATE.fields },

  setContentType: (contentType) => set({ contentType, preset: null }),
  setIsDynamic: (isDynamic) => set({ isDynamic }),
  patchFields: (patch) =>
    set((s) => ({ fields: { ...s.fields, ...patch }, preset: null })),
  setFgMode: (fgMode) => set({ fgMode, preset: null }),
  setFgColor: (fgColor) => set({ fgColor, preset: null }),
  setFgColor2: (fgColor2) => set({ fgColor2, preset: null }),
  setBgColor: (bgColor) => set({ bgColor, preset: null }),
  setBgTransparent: (bgTransparent) => set({ bgTransparent, preset: null }),
  setBodyStyle: (bodyStyle) => set({ bodyStyle, preset: null, styleCombo: null }),
  setEyeFrame: (eyeFrame) => set({ eyeFrame, preset: null, styleCombo: null }),
  setEyeBall: (eyeBall) => set({ eyeBall, preset: null, styleCombo: null }),
  setLogo: (logoDataUrl) =>
    set({
      logoDataUrl,
      errorCorrection: logoDataUrl ? "H" : DEFAULT_QR_STATE.errorCorrection,
      preset: null,
    }),
  setLogoSize: (logoSize) => set({ logoSize, preset: null }),
  setLogoMargin: (logoMargin) => set({ logoMargin, preset: null }),
  setLogoShape: (logoShape) => set({ logoShape, preset: null }),
  setResolution: (resolution) => set({ resolution }),
  applyTemplate: (id) => set(applyPreset(id)),
  reset: () => set({ ...DEFAULT_QR_STATE, fields: { ...DEFAULT_QR_STATE.fields } }),
}));

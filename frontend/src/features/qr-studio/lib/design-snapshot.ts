import type { QrStudioState } from "../types";
import { DEFAULT_FIELDS, DEFAULT_QR_STATE } from "../types";

/** Serializable designer look saved with a trackable QR asset. */
export type QrDesignSnapshot = Omit<QrStudioState, "isDynamic">;

export function toDesignSnapshot(state: QrStudioState): QrDesignSnapshot {
  const { isDynamic: _ignored, ...rest } = state;
  return {
    ...rest,
    fields: { ...rest.fields },
  };
}

export function parseDesignSnapshot(raw: string | null | undefined): QrDesignSnapshot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<QrStudioState>;
    if (!parsed || typeof parsed !== "object") return null;
    const merged: QrStudioState = {
      ...DEFAULT_QR_STATE,
      ...parsed,
      fields: { ...DEFAULT_FIELDS, ...(parsed.fields ?? {}) },
      isDynamic: true,
    };
    return toDesignSnapshot(merged);
  } catch {
    return null;
  }
}

export function designToStudioState(design: QrDesignSnapshot): QrStudioState {
  return {
    ...DEFAULT_QR_STATE,
    ...design,
    fields: { ...DEFAULT_FIELDS, ...design.fields },
    isDynamic: true,
  };
}

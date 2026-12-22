import type { ProfileSection } from "@/lib/section-types";

export const CONTACT_SAVE_SORTABLE_ID = "__contact_save__";

/** Index among links (0 = before first). `null` means after all links. */
export function getContactSaveAmongLinksIndex(
  sections: ProfileSection[] | undefined | null,
): number | null {
  const section = sections?.find((s) => s.section_type === "contact_save");
  if (!section) return null;
  const raw = section.config?.amongLinksIndex;
  return typeof raw === "number" && Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : null;
}

export function clampContactSaveIndex(index: number | null | undefined, linkCount: number): number {
  if (index == null || !Number.isFinite(index)) return linkCount;
  return Math.min(Math.max(0, Math.floor(index)), linkCount);
}

export function withContactSaveConfig(
  sections: ProfileSection[],
  amongLinksIndex: number,
): ProfileSection[] {
  const next = sections.map((s) => ({ ...s }));
  const idx = next.findIndex((s) => s.section_type === "contact_save");
  if (idx >= 0) {
    next[idx] = {
      ...next[idx],
      visible: true,
      config: { ...(next[idx].config ?? {}), amongLinksIndex },
    };
    return next;
  }
  next.push({
    id: CONTACT_SAVE_SORTABLE_ID,
    section_type: "contact_save",
    position: next.length,
    visible: true,
    title: "Save contact",
    config: { amongLinksIndex },
  });
  return next.map((s, i) => ({ ...s, position: i }));
}

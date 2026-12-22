export type LinkScheduleFields = {
  active: number | boolean;
  scheduled_at: Date | string | null;
  scheduled_end_at: Date | string | null;
  schedule_weekdays?: number[] | string | null;
  schedule_daily_start?: string | Date | null;
  schedule_daily_end?: string | Date | null;
};

export function parseWeekdays(raw: number[] | string | null | undefined): number[] | null {
  if (raw == null) return null;
  if (Array.isArray(raw)) return raw.length ? raw : null;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as number[];
      return Array.isArray(parsed) && parsed.length ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

/** "16:04:00" | Date -> minutes since midnight */
export function timeToMinutes(raw: string | Date | null | undefined): number | null {
  if (raw == null) return null;
  if (raw instanceof Date) return raw.getHours() * 60 + raw.getMinutes();
  const match = String(raw).match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatTimeForApi(raw: string | Date | null | undefined): string | null {
  const mins = timeToMinutes(raw);
  if (mins == null) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
}

export function isLinkPubliclyVisible(link: LinkScheduleFields, now = new Date()): boolean {
  if (!link.active) return false;

  if (link.scheduled_at && new Date(link.scheduled_at) > now) return false;
  if (link.scheduled_end_at && new Date(link.scheduled_end_at) <= now) return false;

  const weekdays = parseWeekdays(link.schedule_weekdays);
  if (weekdays) {
    if (!weekdays.includes(now.getDay())) return false;
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const startMins = timeToMinutes(link.schedule_daily_start);
    const endMins = timeToMinutes(link.schedule_daily_end);
    if (startMins != null && nowMins < startMins) return false;
    if (endMins != null && nowMins >= endMins) return false;
  }

  return true;
}

/** @deprecated Use isLinkPubliclyVisible in application code instead */
export const LINK_PUBLICLY_VISIBLE_SQL = `(active = 1
  AND (scheduled_at IS NULL OR scheduled_at <= NOW())
  AND (scheduled_end_at IS NULL OR scheduled_end_at > NOW())
  AND (schedule_weekdays IS NULL))`;

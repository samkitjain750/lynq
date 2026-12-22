import type { Link } from "@/lib/api";

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const SCHEDULE_PRESETS = {
  daily: { label: "Every day", days: [0, 1, 2, 3, 4, 5, 6] },
  weekdays: { label: "Mon–Fri", days: [1, 2, 3, 4, 5] },
  weekend: { label: "Sat–Sun", days: [0, 6] },
} as const;

export type ScheduleMode = "off" | "once" | "weekly";

export function parseWeekdays(raw: number[] | null | undefined): number[] | null {
  if (!raw?.length) return null;
  return raw;
}

function timeToMinutes(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const match = raw.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function toTimeInputValue(raw: string | null | undefined): string {
  if (!raw) return "";
  const match = String(raw).match(/^(\d{1,2}):(\d{2})/);
  if (!match) return "";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

export function fromTimeInputValue(value: string): string | null {
  if (!value.trim()) return null;
  return `${value}:00`;
}

export function inferScheduleMode(link: Pick<Link, "scheduled_at" | "scheduled_end_at" | "schedule_weekdays">): ScheduleMode {
  if (link.schedule_weekdays?.length) return "weekly";
  if (link.scheduled_at || link.scheduled_end_at) return "once";
  return "off";
}

export function isLinkPubliclyVisible(
  link: Pick<
    Link,
    "active" | "scheduled_at" | "scheduled_end_at" | "schedule_weekdays" | "schedule_daily_start" | "schedule_daily_end"
  >,
  now = new Date(),
) {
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

export type LinkScheduleStatus = "live" | "scheduled" | "ended" | "off" | "outside_hours";

export function linkScheduleStatus(
  link: Pick<
    Link,
    "active" | "scheduled_at" | "scheduled_end_at" | "schedule_weekdays" | "schedule_daily_start" | "schedule_daily_end"
  >,
  now = new Date(),
): LinkScheduleStatus {
  if (!link.active) return "off";
  if (link.scheduled_at && new Date(link.scheduled_at) > now) return "scheduled";
  if (link.scheduled_end_at && new Date(link.scheduled_end_at) <= now) return "ended";
  if (link.schedule_weekdays?.length && !link.schedule_weekdays.includes(now.getDay())) return "outside_hours";
  if (link.schedule_weekdays?.length) {
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const startMins = timeToMinutes(link.schedule_daily_start);
    const endMins = timeToMinutes(link.schedule_daily_end);
    if (startMins != null && nowMins < startMins) return "outside_hours";
    if (endMins != null && nowMins >= endMins) return "outside_hours";
  }
  return "live";
}

export function formatWeeklySummary(link: Pick<Link, "schedule_weekdays" | "schedule_daily_start" | "schedule_daily_end">): string {
  if (!link.schedule_weekdays?.length) return "";
  const days = link.schedule_weekdays.map((d) => WEEKDAY_LABELS[d]).join(", ");
  const start = toTimeInputValue(link.schedule_daily_start);
  const end = toTimeInputValue(link.schedule_daily_end);
  if (start && end) return `${days} · ${start}–${end}`;
  if (start) return `${days} · from ${start}`;
  return days;
}

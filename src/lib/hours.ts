import type { OpeningSlot } from "./menu-types";

/** Weekday (0 = Monday) and minutes since midnight in a given IANA time zone. */
export function zonedParts(date: Date, timeZone: string): { weekday: number; minutes: number; isoDate: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  return {
    weekday,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
    isoDate: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export interface OpenStatus {
  open: boolean;
  /** "HH:MM" closing time when open. */
  closesAt?: string;
  /** Next opening when closed. dayOffset 0 = today, 1 = tomorrow… */
  next?: { weekday: number; opensAt: string; dayOffset: number };
  /** True when there are no hours at all. */
  unknown?: boolean;
}

/**
 * Handles slots that run past midnight (closes_at <= opens_at): e.g. Fri 11:00–01:00 means
 * the restaurant is open on Saturday at 00:30.
 */
export function openStatus(slots: OpeningSlot[], now: Date, timeZone: string): OpenStatus {
  if (slots.length === 0) return { open: false, unknown: true };
  const { weekday, minutes } = zonedParts(now, timeZone);
  for (const s of slots) {
    const o = toMin(s.opens_at);
    const c = toMin(s.closes_at);
    const overnight = c <= o;
    if (s.weekday === weekday && minutes >= o && (overnight || minutes < c)) return { open: true, closesAt: s.closes_at };
    const prev = (weekday + 6) % 7;
    if (overnight && s.weekday === prev && minutes < c) return { open: true, closesAt: s.closes_at };
  }
  for (let offset = 0; offset < 8; offset++) {
    const day = (weekday + offset) % 7;
    const candidates = slots
      .filter((s) => s.weekday === day && (offset > 0 || toMin(s.opens_at) > minutes))
      .sort((a, b) => toMin(a.opens_at) - toMin(b.opens_at));
    if (candidates[0]) return { open: false, next: { weekday: day, opensAt: candidates[0].opens_at, dayOffset: offset } };
  }
  return { open: false, unknown: true };
}

/** Group slots by weekday for display: [{weekday, ranges: ["11:00–23:30"]}] */
export function weeklySchedule(slots: OpeningSlot[]): { weekday: number; ranges: string[] }[] {
  return Array.from({ length: 7 }, (_, weekday) => ({
    weekday,
    ranges: slots
      .filter((s) => s.weekday === weekday)
      .sort((a, b) => toMin(a.opens_at) - toMin(b.opens_at))
      .map((s) => `${s.opens_at.replace(":", "h")}–${s.closes_at.replace(":", "h")}`),
  }));
}

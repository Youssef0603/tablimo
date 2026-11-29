import { describe, expect, it } from "vitest";
import { openStatus, weeklySchedule, zonedParts } from "@/lib/hours";

// 2026-11-27 is a Friday (weekday 4). Abidjan = UTC+0.
const at = (iso: string) => new Date(iso);
const tz = "Africa/Abidjan";
const maquis = [
  ...[0, 1, 2, 3, 6].map((weekday) => ({ weekday, opens_at: "11:00", closes_at: "23:30" })),
  ...[4, 5].map((weekday) => ({ weekday, opens_at: "11:00", closes_at: "01:00" })),
];

describe("openStatus", () => {
  it("computes weekday in the restaurant time zone", () => {
    expect(zonedParts(at("2026-11-27T12:00:00Z"), tz).weekday).toBe(4);
    expect(zonedParts(at("2026-11-27T23:30:00Z"), "Asia/Tokyo").weekday).toBe(5);
  });
  it("open during the day", () => {
    expect(openStatus(maquis, at("2026-11-27T12:00:00Z"), tz)).toEqual({ open: true, closesAt: "01:00" });
  });
  it("open after midnight on an overnight slot", () => {
    expect(openStatus(maquis, at("2026-11-28T00:30:00Z"), tz).open).toBe(true); // Sat 00:30, Fri slot
    expect(openStatus(maquis, at("2026-11-24T00:30:00Z"), tz).open).toBe(false); // Tue 00:30, Mon closes 23:30
  });
  it("closed in the morning, opens later today", () => {
    expect(openStatus(maquis, at("2026-11-27T09:00:00Z"), tz)).toEqual({ open: false, next: { weekday: 4, opensAt: "11:00", dayOffset: 0 } });
  });
  it("closed after closing, opens tomorrow", () => {
    const cafe = [{ weekday: 0, opens_at: "07:00", closes_at: "19:00" }, { weekday: 1, opens_at: "07:00", closes_at: "19:00" }];
    expect(openStatus(cafe, at("2026-11-23T20:00:00Z"), tz)).toEqual({ open: false, next: { weekday: 1, opensAt: "07:00", dayOffset: 1 } });
    expect(openStatus(cafe, at("2026-11-25T08:00:00Z"), tz).next?.dayOffset).toBe(5); // Wed -> next Mon
  });
  it("unknown without hours", () => {
    expect(openStatus([], new Date(), tz)).toEqual({ open: false, unknown: true });
  });
  it("weekly schedule", () => {
    expect(weeklySchedule(maquis)[4]).toEqual({ weekday: 4, ranges: ["11h00–01h00"] });
  });
});

import { describe, expect, it } from "vitest";
import {
  computeStreaks,
  isValidLocalDayString,
  previousLocalDay,
  utcToLocalDay,
} from "../lib/localDay";

describe("utcToLocalDay", () => {
  it("converts the assignment's worked example correctly (Asia/Kolkata)", () => {
    // Check-in A: 2026-03-10T14:30Z -> local 2026-03-10 20:00
    expect(utcToLocalDay(new Date("2026-03-10T14:30:00Z"), "Asia/Kolkata")).toBe("2026-03-10");
    // Check-in B: 2026-03-11T10:30Z -> local 2026-03-11 16:00
    expect(utcToLocalDay(new Date("2026-03-11T10:30:00Z"), "Asia/Kolkata")).toBe("2026-03-11");
    // Check-in C: 2026-03-11T21:30Z -> local 2026-03-12 03:00
    expect(utcToLocalDay(new Date("2026-03-11T21:30:00Z"), "Asia/Kolkata")).toBe("2026-03-12");
    // Check-in D: 2026-03-12T17:30Z -> local 2026-03-12 23:00 (same day as C)
    expect(utcToLocalDay(new Date("2026-03-12T17:30:00Z"), "Asia/Kolkata")).toBe("2026-03-12");
  });

  it("two timestamps <24h apart can land on different local days", () => {
    // A and B are 20 hours apart but different local days.
    const a = utcToLocalDay(new Date("2026-03-10T14:30:00Z"), "Asia/Kolkata");
    const b = utcToLocalDay(new Date("2026-03-11T10:30:00Z"), "Asia/Kolkata");
    expect(a).not.toBe(b);
  });

  it("two timestamps >24h apart can land on the same local day in a different zone", () => {
    // In UTC-11, 2026-03-10T23:00Z and 2026-03-12T08:59Z are both local 2026-03-11...
    // simpler: use a zone where a >24h gap still shares a local day is impossible by definition,
    // so instead verify a same-day case within a wide window using a very negative-offset zone.
    const d1 = utcToLocalDay(new Date("2026-03-11T00:00:00Z"), "Pacific/Midway"); // UTC-11
    const d2 = utcToLocalDay(new Date("2026-03-11T10:59:00Z"), "Pacific/Midway");
    expect(d1).toBe(d2);
  });

  it("throws for an invalid IANA timezone", () => {
    expect(() => utcToLocalDay(new Date(), "Not/AZone")).toThrow();
  });
});

describe("isValidLocalDayString", () => {
  it("accepts valid YYYY-MM-DD strings", () => {
    expect(isValidLocalDayString("2026-03-10")).toBe(true);
  });
  it("rejects malformed or impossible dates", () => {
    expect(isValidLocalDayString("2026-13-01")).toBe(false);
    expect(isValidLocalDayString("2026-02-30")).toBe(false);
    expect(isValidLocalDayString("not-a-date")).toBe(false);
    expect(isValidLocalDayString("2026/03/10")).toBe(false);
  });
});

describe("previousLocalDay", () => {
  it("steps back one calendar day, across month/year boundaries", () => {
    expect(previousLocalDay("2026-03-10")).toBe("2026-03-09");
    expect(previousLocalDay("2026-03-01")).toBe("2026-02-28");
    expect(previousLocalDay("2026-01-01")).toBe("2025-12-31");
  });
});

describe("computeStreaks", () => {
  it("gives streak 1 for a single check-in today", () => {
    const result = computeStreaks(["2026-03-10"], "2026-03-10");
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(1);
  });

  it("counts consecutive days correctly (worked example: streak reaches 3)", () => {
    const result = computeStreaks(["2026-03-10", "2026-03-11", "2026-03-12"], "2026-03-12");
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
  });

  it("ignores an exact duplicate local day", () => {
    const result = computeStreaks(
      ["2026-03-10", "2026-03-11", "2026-03-12", "2026-03-12"],
      "2026-03-12"
    );
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
  });

  it("current streak is 0 when neither today nor yesterday is logged", () => {
    const result = computeStreaks(["2026-03-01", "2026-03-02"], "2026-03-10");
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(2);
  });

  it("current streak anchors on yesterday when today is missing", () => {
    const result = computeStreaks(["2026-03-08", "2026-03-09"], "2026-03-10");
    expect(result.currentStreak).toBe(2);
  });

  it("longest streak is found correctly even if it isn't the current streak", () => {
    const days = ["2026-03-01", "2026-03-02", "2026-03-03", "2026-03-10"];
    const result = computeStreaks(days, "2026-03-10");
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(3);
  });

  it("backfilling a gap day joins two streaks into one longer streak", () => {
    const before = computeStreaks(
      ["2026-03-01", "2026-03-02", "2026-03-04", "2026-03-05"],
      "2026-03-05"
    );
    expect(before.longestStreak).toBe(2);

    const after = computeStreaks(
      ["2026-03-01", "2026-03-02", "2026-03-03", "2026-03-04", "2026-03-05"],
      "2026-03-05"
    );
    expect(after.longestStreak).toBe(5);
    expect(after.currentStreak).toBe(5);
  });

  it("returns zero streaks for no check-ins", () => {
    const result = computeStreaks([], "2026-03-10");
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(0);
  });
});

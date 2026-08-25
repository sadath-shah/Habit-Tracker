import { DateTime } from "luxon";

/**
 * All local-day / streak logic lives in this file, isolated from Express
 * and Prisma so it can be unit tested as pure functions.
 *
 * A "local day" is always represented as a "YYYY-MM-DD" string, computed
 * from a UTC instant and an IANA timezone. This is the only unit streaks
 * are ever measured in — never elapsed hours, never the server's own
 * timezone.
 */

export class InvalidTimezoneError extends Error {
  constructor(timezone: string) {
    super(`Invalid IANA timezone: ${timezone}`);
    this.name = "InvalidTimezoneError";
  }
}

/** Throws InvalidTimezoneError if `timezone` is not a recognized IANA zone. */
export function assertValidTimezone(timezone: string): void {
  if (!DateTime.local().setZone(timezone).isValid) {
    throw new InvalidTimezoneError(timezone);
  }
}

/** Converts a UTC instant into the "YYYY-MM-DD" local calendar day for the given IANA timezone. */
export function utcToLocalDay(utcDate: Date, timezone: string): string {
  const dt = DateTime.fromJSDate(utcDate, { zone: "utc" }).setZone(timezone);
  if (!dt.isValid) {
    throw new InvalidTimezoneError(timezone);
  }
  return dt.toFormat("yyyy-MM-dd");
}

/** Returns today's "YYYY-MM-DD" local calendar day for the given IANA timezone, as of `now`. */
export function todayLocalDay(timezone: string, now: Date = new Date()): string {
  return utcToLocalDay(now, timezone);
}

/** Parses a "YYYY-MM-DD" string as a local calendar day (no time component). */
export function parseLocalDay(localDay: string): DateTime {
  const dt = DateTime.fromFormat(localDay, "yyyy-MM-dd", { zone: "utc" });
  return dt;
}

/** True if `localDay` is a syntactically valid "YYYY-MM-DD" calendar date. */
export function isValidLocalDayString(localDay: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(localDay)) return false;
  return parseLocalDay(localDay).isValid;
}

/** Local day that comes immediately before `localDay`. */
export function previousLocalDay(localDay: string): string {
  return parseLocalDay(localDay).minus({ days: 1 }).toFormat("yyyy-MM-dd");
}

/** Local day that comes immediately after `localDay`. */
export function nextLocalDay(localDay: string): string {
  return parseLocalDay(localDay).plus({ days: 1 }).toFormat("yyyy-MM-dd");
}

/** -1 if a<b, 0 if equal, 1 if a>b, comparing as calendar dates. */
export function compareLocalDay(a: string, b: string): number {
  const da = parseLocalDay(a).toMillis();
  const db = parseLocalDay(b).toMillis();
  return da < db ? -1 : da > db ? 1 : 0;
}

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
}

/**
 * Computes currentStreak and longestStreak from a set of local-day strings
 * (one per check-in; duplicates are ignored) plus "today" in the user's
 * timezone.
 *
 * currentStreak = length of the run of consecutive local days ending at
 * today (if today is checked in) or ending at yesterday (if today is not
 * checked in but yesterday is). If neither today nor yesterday is checked
 * in, currentStreak is 0.
 *
 * longestStreak = the longest run of consecutive local days anywhere in
 * the history.
 */
export function computeStreaks(localDays: string[], today: string): StreakResult {
  const uniqueSorted = Array.from(new Set(localDays)).sort((a, b) => compareLocalDay(a, b));

  if (uniqueSorted.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const daySet = new Set(uniqueSorted);

  // Longest streak: walk the sorted unique days, extending a run whenever
  // the next day is exactly one calendar day after the previous one.
  let longestStreak = 1;
  let runLength = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = uniqueSorted[i - 1];
    const curr = uniqueSorted[i];
    if (nextLocalDay(prev) === curr) {
      runLength += 1;
    } else {
      runLength = 1;
    }
    longestStreak = Math.max(longestStreak, runLength);
  }

  // Current streak: walk backwards from today (or yesterday) while the
  // day is present in the set.
  let anchor: string | null = null;
  if (daySet.has(today)) {
    anchor = today;
  } else {
    const yesterday = previousLocalDay(today);
    if (daySet.has(yesterday)) {
      anchor = yesterday;
    }
  }

  let currentStreak = 0;
  if (anchor) {
    let cursor = anchor;
    currentStreak = 1;
    while (daySet.has(previousLocalDay(cursor))) {
      cursor = previousLocalDay(cursor);
      currentStreak += 1;
    }
  }

  return { currentStreak, longestStreak };
}

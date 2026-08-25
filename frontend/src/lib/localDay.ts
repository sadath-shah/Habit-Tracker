import { DateTime } from "luxon";

/**
 * Frontend-only helpers for *displaying* dates in the user's timezone and
 * constraining date pickers for UX. These never decide whether a streak is
 * alive — that determination always comes from the backend's
 * currentStreak/longestStreak/completedToday fields.
 */

export function todayInTimezone(timezone: string): string {
  return DateTime.now().setZone(timezone).toFormat("yyyy-MM-dd");
}

/**
 * Converts a UTC instant (as returned by the API, e.g. a habit's
 * `createdAt`) into the "YYYY-MM-DD" local calendar day for `timezone`.
 * Mirrors the backend's `utcToLocalDay` so the date picker's bounds always
 * agree with what the server will actually accept — never derive a local
 * day by slicing the UTC string directly, since that silently drifts by a
 * day whenever the UTC and local dates disagree.
 */
export function utcInstantToLocalDay(utcIso: string, timezone: string): string {
  return DateTime.fromISO(utcIso, { zone: "utc" }).setZone(timezone).toFormat("yyyy-MM-dd");
}

export function formatLocalDay(localDay: string): string {
  return DateTime.fromISO(localDay).toFormat("cccc, LLL d, yyyy");
}

export function formatLocalDayShort(localDay: string): string {
  return DateTime.fromISO(localDay).toFormat("LLL d");
}

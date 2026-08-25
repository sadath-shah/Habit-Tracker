import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { DateTime } from "luxon";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatLocalDay } from "../lib/localDay";

/**
 * A self-contained month-grid date picker for choosing a backfill day.
 *
 * This component only ever works with "YYYY-MM-DD" calendar-day strings —
 * the same local-day tokens the rest of the app already produces via
 * `todayInTimezone` / `utcInstantToLocalDay`. It never converts a UTC
 * instant to a local day itself, so it can't introduce a second, competing
 * notion of "today" or "local day" — that conversion happens exactly once,
 * upstream, using the user's IANA timezone. Range/equality checks below
 * are plain string comparisons, which sort correctly for ISO dates.
 */

interface CalendarProps {
  /** Selected day, "" if none. */
  value: string;
  onChange: (day: string) => void;
  /** Inclusive lower bound, "YYYY-MM-DD". */
  minDate?: string;
  /** Inclusive upper bound, "YYYY-MM-DD". */
  maxDate?: string;
  /** Today's local day, "YYYY-MM-DD" — used only for the "today" indicator. */
  todayDate: string;
  /** Days that already have a check-in — shown as completed and not selectable. */
  markedDates?: Set<string>;
  className?: string;
}

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toDay(dt: DateTime): string {
  return dt.toFormat("yyyy-MM-dd");
}

function buildWeeks(monthStart: DateTime): DateTime[][] {
  const firstWeekday = monthStart.weekday % 7; // 0 = Sunday
  const gridStart = monthStart.minus({ days: firstWeekday });
  const totalCells = Math.ceil((firstWeekday + monthStart.daysInMonth!) / 7) * 7;

  const days: DateTime[] = [];
  for (let i = 0; i < totalCells; i++) {
    days.push(gridStart.plus({ days: i }));
  }

  const weeks: DateTime[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return weeks;
}

function isSelectable(day: string, minDate?: string, maxDate?: string, marked?: Set<string>) {
  if (minDate && day < minDate) return false;
  if (maxDate && day > maxDate) return false;
  if (marked?.has(day)) return false;
  return true;
}

export function Calendar({ value, onChange, minDate, maxDate, todayDate, markedDates, className }: CalendarProps) {
  const [viewMonth, setViewMonth] = useState(() =>
    DateTime.fromISO(value || todayDate, { zone: "utc" }).startOf("month")
  );
  const [monthDirection, setMonthDirection] = useState<"next" | "prev" | null>(null);
  const [focusedDay, setFocusedDay] = useState(() => {
    for (const candidate of [value, todayDate, minDate]) {
      if (candidate && isSelectable(candidate, minDate, maxDate, markedDates)) return candidate;
    }
    return todayDate;
  });

  const dayRefs = useRef(new Map<string, HTMLButtonElement>());
  const weeks = useMemo(() => buildWeeks(viewMonth), [viewMonth]);

  const prevMonthKey = viewMonth.minus({ months: 1 }).toFormat("yyyy-MM");
  const nextMonthKey = viewMonth.plus({ months: 1 }).toFormat("yyyy-MM");
  const canGoPrev = !minDate || prevMonthKey >= minDate.slice(0, 7);
  const canGoNext = !maxDate || nextMonthKey <= maxDate.slice(0, 7);

  function goToMonth(newMonth: DateTime<boolean>) {
    setMonthDirection(newMonth > viewMonth ? "next" : "prev");
    setViewMonth(newMonth as DateTime<true>);
  }

  function focusDay(day: string) {
    setFocusedDay(day);
    const monthKey = day.slice(0, 7);
    if (monthKey !== viewMonth.toFormat("yyyy-MM")) {
      goToMonth(DateTime.fromISO(day, { zone: "utc" }).startOf("month"));
    }
    requestAnimationFrame(() => dayRefs.current.get(day)?.focus());
  }

  function handleGridKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    const base = DateTime.fromISO(focusedDay, { zone: "utc" });
    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        focusDay(toDay(base.minus({ days: 1 })));
        break;
      case "ArrowRight":
        e.preventDefault();
        focusDay(toDay(base.plus({ days: 1 })));
        break;
      case "ArrowUp":
        e.preventDefault();
        focusDay(toDay(base.minus({ days: 7 })));
        break;
      case "ArrowDown":
        e.preventDefault();
        focusDay(toDay(base.plus({ days: 7 })));
        break;
      case "PageUp":
        e.preventDefault();
        focusDay(toDay(base.minus({ months: 1 })));
        break;
      case "PageDown":
        e.preventDefault();
        focusDay(toDay(base.plus({ months: 1 })));
        break;
      case "Home":
        e.preventDefault();
        focusDay(toDay(base.startOf("month")));
        break;
      case "End":
        e.preventDefault();
        focusDay(toDay(base.endOf("month").startOf("day")));
        break;
    }
  }

  return (
    <div className={`w-full max-w-[300px] rounded-xl border border-zinc-800/80 bg-zinc-900/80 p-4 shadow-lg shadow-black/20 backdrop-blur-xl ${className ?? ""}`}>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => goToMonth(viewMonth.minus({ months: 1 }))}
          disabled={!canGoPrev}
          aria-label="Previous month"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-white">{viewMonth.toFormat("LLLL yyyy")}</span>
        <button
          type="button"
          onClick={() => goToMonth(viewMonth.plus({ months: 1 }))}
          disabled={!canGoNext}
          aria-label="Next month"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7">
        {WEEKDAY_LABELS.map((d) => (
          <div key={d} className="py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
            {d}
          </div>
        ))}
      </div>

      <div
        key={viewMonth.toFormat("yyyy-MM")}
        className={`grid grid-cols-7 ${
          monthDirection === "next" ? "calendar-slide-next" : monthDirection === "prev" ? "calendar-slide-prev" : ""
        }`}
        onKeyDown={handleGridKeyDown}
      >
        {weeks.flat().map((dt) => {
          const dayStr = toDay(dt);
          const inMonth = dt.month === viewMonth.month;
          const alreadyChecked = Boolean(markedDates?.has(dayStr));
          const outOfRange = (minDate !== undefined && dayStr < minDate) || (maxDate !== undefined && dayStr > maxDate);
          const selectable = inMonth && !outOfRange && !alreadyChecked;
          const selected = value === dayStr;
          const isToday = dayStr === todayDate;

          let stateClasses: string;
          if (!inMonth) {
            stateClasses = "text-zinc-700";
          } else if (selected) {
            stateClasses = "bg-white text-black font-semibold calendar-select-pop";
          } else if (alreadyChecked) {
            stateClasses = "bg-zinc-800 text-zinc-300 ring-1 ring-inset ring-zinc-700 cursor-not-allowed";
          } else if (outOfRange) {
            stateClasses = "text-zinc-700 cursor-not-allowed";
          } else if (isToday) {
            stateClasses = "text-white font-semibold ring-1 ring-inset ring-indigo-500 hover:bg-zinc-800 cursor-pointer";
          } else {
            stateClasses = "text-zinc-300 hover:bg-zinc-800 cursor-pointer";
          }

          const label = `${dt.toFormat("LLLL d, yyyy")}${
            alreadyChecked ? " — already checked in" : isToday ? " — today" : ""
          }`;

          return (
            <div key={dayStr} className="flex items-center justify-center py-0.5">
              <button
                type="button"
                ref={(el) => {
                  if (el) dayRefs.current.set(dayStr, el);
                  else dayRefs.current.delete(dayStr);
                }}
                tabIndex={dayStr === focusedDay ? 0 : -1}
                onFocus={() => setFocusedDay(dayStr)}
                onClick={() => selectable && onChange(dayStr)}
                aria-disabled={!selectable}
                aria-current={isToday ? "date" : undefined}
                aria-pressed={selected}
                aria-label={label}
                title={alreadyChecked ? "Already checked in" : outOfRange ? "Not available" : undefined}
                className={`relative flex h-9 w-9 items-center justify-center rounded-lg text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 focus-visible:ring-offset-zinc-900 ${stateClasses}`}
              >
                {dt.day}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-3 space-y-2 border-t border-zinc-800 pt-3">
        {value && (
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs text-zinc-500">
              Selected <span className="font-semibold text-zinc-200">{formatLocalDay(value)}</span>
            </span>
            <button
              type="button"
              onClick={() => onChange("")}
              className="shrink-0 text-xs font-semibold text-indigo-400 transition hover:text-indigo-300 hover:underline"
            >
              Clear
            </button>
          </div>
        )}
        <div className="flex items-center gap-3 text-[11px] text-zinc-600">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-zinc-500" />
            Checked in
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full ring-1 ring-inset ring-indigo-500" />
            Today
          </span>
        </div>
      </div>
    </div>
  );
}

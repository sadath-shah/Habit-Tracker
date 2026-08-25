import { useState } from "react";
import { DateTime } from "luxon";
import { Check, ChevronDown, Flame } from "lucide-react";
import type { CheckIn, Habit } from "../api/types";
import { AnimatedNumber } from "./ui/animated-number";
import { usePrefersReducedMotion } from "../lib/useReducedMotion";

interface StreakCounterProps {
  habit: Habit;
  checkIns: CheckIn[] | null;
  /** Today's local day, "YYYY-MM-DD", already computed upstream from the user's IANA timezone. */
  todayLocalDay: string;
  /**
   * True for the ~1.3s window right after a check-in that increased the
   * current streak. Owned entirely by the parent (a plain boolean derived
   * from its own event-handler-scoped timer) — this component has no
   * celebration state or timer of its own, so it can't double-trigger.
   */
  celebrating?: boolean;
}

const PARTICLES = [
  { dx: 22, dy: -18, delay: 0 },
  { dx: -20, dy: -20, delay: 40 },
  { dx: 26, dy: 8, delay: 90 },
  { dx: -24, dy: 6, delay: 30 },
  { dx: 6, dy: -26, delay: 70 },
  { dx: -6, dy: 24, delay: 60 },
];

/**
 * Recreates the reference "streak counter" card using only real data:
 * `habit.currentStreak` / `habit.longestStreak` come straight from the
 * backend's local-day streak algorithm (never recomputed here), and the
 * seven-day row and total check-ins are derived from the actual check-in
 * history already loaded on the habit detail page.
 */
export function StreakCounter({ habit, checkIns, todayLocalDay, celebrating = false }: StreakCounterProps) {
  const [explainOpen, setExplainOpen] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const checkedInDays = new Set((checkIns ?? []).map((c) => c.localDay));
  const totalCheckIns = checkIns?.length ?? null;

  const today = DateTime.fromISO(todayLocalDay, { zone: "utc" });
  const monday = today.minus({ days: today.weekday - 1 });
  const week = Array.from({ length: 7 }, (_, i) => {
    const dt = monday.plus({ days: i });
    const dayStr = dt.toFormat("yyyy-MM-dd");
    return {
      label: dt.toFormat("ccc").slice(0, 3),
      dayStr,
      isToday: dayStr === todayLocalDay,
      completed: checkedInDays.has(dayStr),
    };
  });

  return (
    <div className="relative rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6 shadow-lg shadow-black/20 backdrop-blur-xl sm:p-7">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-300">
          <Flame
            className={`h-4 w-4 text-orange-500 ${celebrating && !reducedMotion ? "streak-flame-celebrate" : ""}`}
            strokeWidth={2.25}
          />
          Streak
        </div>
        {celebrating && (
          <span className="streak-message text-xs font-semibold text-orange-400">Streak extended!</span>
        )}
      </div>

      <div className="relative mt-3 flex items-baseline gap-2">
        {celebrating && !reducedMotion && (
          <div aria-hidden className="pointer-events-none absolute -left-2 -top-2">
            <div className="streak-glow-ring absolute h-16 w-16 rounded-full bg-orange-500/25 blur-lg" />
            {PARTICLES.map((p, i) => (
              <span
                key={i}
                className="streak-particle absolute h-1 w-1 rounded-full bg-orange-400"
                style={
                  {
                    "--dx": `${p.dx}px`,
                    "--dy": `${p.dy}px`,
                    animationDelay: `${p.delay}ms`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}
        <AnimatedNumber
          value={habit.currentStreak}
          className="text-5xl font-semibold tabular-nums tracking-tight text-white"
        />
        <span className="text-lg text-zinc-500">days</span>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-2">
        {week.map((day) => (
          <div key={day.dayStr} className="flex flex-col items-center gap-2">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-medium transition ${
                day.completed
                  ? "bg-white text-black"
                  : day.isToday
                    ? "ring-1 ring-inset ring-white text-white"
                    : "ring-1 ring-inset ring-zinc-800 text-zinc-700"
              }`}
              aria-label={`${day.label}${day.completed ? ", completed" : day.isToday ? ", today" : ""}`}
            >
              {day.completed ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
            </div>
            <span className={`text-xs ${day.isToday ? "text-white" : "text-zinc-600"}`}>{day.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-zinc-800 pt-5">
        <div>
          <div className="text-xs uppercase tracking-wide text-zinc-500">Longest Streak</div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-white">
            <AnimatedNumber value={habit.longestStreak} /> <span className="text-sm font-normal text-zinc-500">days</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wide text-zinc-500">Total Check-ins</div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-white">
            {totalCheckIns === null ? "—" : <AnimatedNumber value={totalCheckIns} />}
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-zinc-800 pt-4">
        <button
          type="button"
          onClick={() => setExplainOpen((v) => !v)}
          aria-expanded={explainOpen}
          className="flex w-full items-center justify-between text-sm font-medium text-zinc-300 transition hover:text-white"
        >
          How do streaks work?
          <ChevronDown className={`h-4 w-4 transition-transform ${explainOpen ? "rotate-180" : ""}`} />
        </button>
        {explainOpen && (
          <ul className="mt-3 space-y-2 text-sm text-zinc-500">
            <li className="flex gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-600" />
              Check in once per local day to build your streak — extra check-ins the same day
              aren't needed or allowed.
            </li>
            <li className="flex gap-2">
              <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-600" />
              Your current streak counts consecutive local days ending today, or yesterday if
              you haven't checked in yet today.
            </li>
            <li className="flex gap-2">
              <span className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-inset ring-zinc-600" />
              Missing both today and yesterday resets your current streak to 0 — your longest
              streak is always preserved.
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}

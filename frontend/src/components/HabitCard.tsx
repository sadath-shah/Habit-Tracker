import { useRef } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Flame, Trophy } from "lucide-react";
import type { Habit } from "../api/types";
import { Spinner } from "./Spinner";
import { AnimatedNumber } from "./ui/animated-number";
import { usePrefersReducedMotion } from "../lib/useReducedMotion";

interface Props {
  habit: Habit;
  onCheckIn: (habitId: string) => void;
  checkingIn: boolean;
  /**
   * True for the ~1.3s window right after a check-in that increased this
   * habit's streak. Owned entirely by the parent (a plain boolean derived
   * from its own event-handler-scoped timer) — this component has no
   * celebration state or timer of its own, so it can't double-trigger.
   */
  celebrating?: boolean;
}

const PARTICLES = [
  { dx: 18, dy: -16, delay: 0 },
  { dx: -16, dy: -18, delay: 40 },
  { dx: 22, dy: 6, delay: 80 },
  { dx: -20, dy: 4, delay: 20 },
  { dx: 4, dy: -22, delay: 60 },
];

export function HabitCard({ habit, onCheckIn, checkingIn, celebrating = false }: Props) {
  const reducedMotion = usePrefersReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
    if (!cardRef.current || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty("--glow-x", `${((e.clientX - rect.left) / rect.width) * 100}%`);
    cardRef.current.style.setProperty("--glow-y", `${((e.clientY - rect.top) / rect.height) * 100}%`);
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-5 shadow-lg shadow-black/20 backdrop-blur-xl transition-all duration-300 hover:border-zinc-600 motion-safe:hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10"
    >
      {/* Extremely subtle cursor-following glow (desktop hover only, via CSS custom properties set on mousemove). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(220px circle at var(--glow-x, 50%) var(--glow-y, 50%), rgba(99, 102, 241, 0.08), transparent 70%)",
        }}
      />

      {celebrating && !reducedMotion && (
        <div aria-hidden className="pointer-events-none absolute left-5 top-5">
          <div className="streak-glow-ring absolute -inset-3 rounded-full bg-orange-500/30 blur-md" />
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

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/habits/${habit.id}`} className="block truncate text-base font-semibold text-white transition group-hover:translate-x-0.5">
            {habit.name}
          </Link>
          {habit.description && <p className="mt-0.5 truncate text-sm text-zinc-500">{habit.description}</p>}
        </div>

        {habit.completedToday ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300">
            <Check className="h-3.5 w-3.5" />
            Done
          </span>
        ) : (
          <button
            onClick={() => onCheckIn(habit.id)}
            disabled={checkingIn}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-60"
          >
            {checkingIn && <Spinner className="h-3.5 w-3.5" />}
            Check in
          </button>
        )}
      </div>

      <div className="relative mt-5 flex items-center gap-5">
        <div className="flex items-center gap-1.5">
          <Flame
            className={`h-4 w-4 text-orange-500 ${celebrating && !reducedMotion ? "streak-flame-celebrate" : ""}`}
            strokeWidth={2.25}
          />
          <AnimatedNumber value={habit.currentStreak} className="text-lg font-semibold tabular-nums text-white" />
          <span className="text-xs text-zinc-500">current</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Trophy className="h-4 w-4 text-zinc-500" strokeWidth={2.25} />
          <AnimatedNumber value={habit.longestStreak} className="text-lg font-semibold tabular-nums text-white" />
          <span className="text-xs text-zinc-500">longest</span>
        </div>
        {celebrating && (
          <span className="streak-message text-xs font-medium text-orange-400">Streak extended!</span>
        )}
      </div>

      <Link
        to={`/habits/${habit.id}`}
        className="group/link relative mt-4 flex items-center gap-1 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        View Details
        <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover/link:translate-x-0 group-hover/link:opacity-100" />
      </Link>
    </div>
  );
}

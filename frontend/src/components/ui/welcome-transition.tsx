import { useEffect } from "react";
import { Flame } from "lucide-react";
import { usePrefersReducedMotion } from "../../lib/useReducedMotion";

interface WelcomeTransitionProps {
  onDone: () => void;
}

/**
 * One-time overlay shown right after a successful login, before the
 * dashboard is visible. Purely presentational — it doesn't touch auth
 * state itself; mounted app-wide in App.tsx (gated on AuthContext's
 * `justLoggedIn` flag, never set on page refresh/session restore) so it
 * covers the login->dashboard route swap regardless of route or timing.
 */
export function WelcomeTransition({ onDone }: WelcomeTransitionProps) {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const duration = reducedMotion ? 450 : 1500;
    const timer = setTimeout(onDone, duration);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black ${
        reducedMotion ? "" : "welcome-overlay"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className={`text-center ${reducedMotion ? "" : "welcome-sequence"}`}>
        <div className="flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 ring-1 ring-inset ring-zinc-700">
            <Flame className="h-5 w-5 text-indigo-400" strokeWidth={2.25} />
          </span>
          <span className="text-2xl font-semibold tracking-tight text-white">HabitFlow</span>
        </div>
        <p className={`mt-3 text-sm text-zinc-400 ${reducedMotion ? "" : "welcome-subtitle"}`}>
          Welcome back.
        </p>
      </div>
    </div>
  );
}

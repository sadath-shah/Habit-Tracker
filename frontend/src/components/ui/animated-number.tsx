import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../../lib/useReducedMotion";

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  className?: string;
}

/**
 * Renders a number that smoothly counts from its previous value to its new
 * one whenever `value` changes (e.g. a streak going 6 -> 7 after a
 * check-in). If `value` doesn't change, nothing animates. The number
 * itself always comes from the caller — this component never invents or
 * recomputes a streak, it only animates the display of one.
 */
export function AnimatedNumber({ value, duration = 500, className }: AnimatedNumberProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);
  const rafRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    if (from === to) return;

    if (reducedMotion) {
      setDisplay(to);
      prevRef.current = to;
      return;
    }

    const start = performance.now();
    function tick(now: number) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration, reducedMotion]);

  return <span className={className}>{display}</span>;
}

/**
 * Fixed, full-viewport aurora layer mounted once at the app root so every
 * page (auth screens + authenticated app) shares the exact same background.
 * Purely decorative — `aria-hidden` and `pointer-events-none` so it never
 * interferes with interaction or screen readers. All motion is disabled
 * automatically for users with `prefers-reduced-motion: reduce` (see the
 * matching media query in index.css).
 */
export function AuroraBackground() {
  return (
    <div className="aurora-root" aria-hidden="true">
      <div className="aurora-shape aurora-shape-1" />
      <div className="aurora-shape aurora-shape-2" />
      <div className="aurora-shape aurora-shape-3" />
      <div className="aurora-shape aurora-shape-4" />
      <div className="aurora-grain" />
      <div className="aurora-overlay" />
    </div>
  );
}

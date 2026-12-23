/**
 * The mark: a spiral staircase seen from above. Five treads turn round a centre post, each
 * reaching further out than the last. One tread is one stage of the cycle, so the same
 * drawing works as the logo, as a stage icon and as the readiness chart.
 */

const TREADS = 5;
const GAP = 5; // degrees between treads

const at = (r: number, degrees: number) => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
};

export function treadPath(index: number, inner: number, outer: number) {
  const step = 360 / TREADS;
  // The gap is a constant width, so it needs more degrees near the centre.
  const from = index * step;
  const to = from + step;
  const trim = (r: number) => (GAP * 24) / Math.max(r, 12);
  const a = trim(outer) / 2;
  const b = trim(inner) / 2;
  return `M ${at(inner, from + b)} L ${at(outer, from + a)} A ${outer} ${outer} 0 0 1 ${at(outer, to - a)} L ${at(inner, to - b)} A ${inner} ${inner} 0 0 0 ${at(inner, from + b)} Z`;
}

const INNER = 17;
export const LOGO_RADII = [30, 34.5, 39, 43.5, 48];

export function Logo({ className, tread = "currentColor", post = "var(--brass)" }: { className?: string; tread?: string; post?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {LOGO_RADII.map((r, i) => (
        <path key={i} d={treadPath(i, INNER, r)} fill={tread} />
      ))}
      <circle cx="50" cy="50" r="8.5" fill={post} />
    </svg>
  );
}

/** The mark at work: the treads light one after another, going up. Decorative, so say what's loading beside it. */
export function Loader({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {LOGO_RADII.map((r, i) => (
        <path key={i} d={treadPath(i, INNER, r)} fill="currentColor" className="animate-tread" style={{ animationDelay: `${i * 140}ms` }} />
      ))}
      <circle cx="50" cy="50" r="8.5" fill="currentColor" />
    </svg>
  );
}

/** The same drawing with one tread picked out, used beside each stage's name. */
export function StageGlyph({ index, className, done = false }: { index: number; className?: string; done?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {LOGO_RADII.map((r, i) => (
        <path key={i} d={treadPath(i, INNER, r)} fill={i === index ? "var(--brass)" : "currentColor"} opacity={i === index ? 1 : done && i < index ? 0.75 : 0.35} />
      ))}
      <circle cx="50" cy="50" r="8.5" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

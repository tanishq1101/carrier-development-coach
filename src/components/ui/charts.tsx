import clsx from "clsx";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

/** Good, middling or poor. Always shown with an icon and a word, never by colour alone. */
export const band = (score: number) => (score >= 75 ? "good" : score >= 50 ? "warn" : "bad");
const ICON = { good: CheckCircle2, warn: AlertTriangle, bad: XCircle };
const INK = { good: "text-good", warn: "text-warn", bad: "text-bad" };

export function BandIcon({ score, className }: { score: number; className?: string }) {
  const b = band(score);
  const Icon = ICON[b];
  return <Icon className={clsx("shrink-0", INK[b], className ?? "size-4")} aria-hidden="true" />;
}

/** One measure against its maximum. */
export function Meter({ value, max = 100, label, className }: { value: number; max?: number; label: string; className?: string }) {
  const share = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label} title={`${label}: ${value} of ${max}`} className={clsx("h-2 overflow-hidden rounded-sm bg-sunk", className)}>
      <div className="h-full rounded-r-sm bg-dado dark:bg-link" style={{ width: `${share * 100}%` }} />
    </div>
  );
}

/** A score over time. Every point has its own hover label and the values are listed for screen readers. */
export function History({ points, label }: { points: { at: string; value: number; note: string }[]; label: string }) {
  if (points.length < 2) return null;
  const w = 320;
  const h = 96;
  const pad = { l: 26, r: 14, t: 14, b: 8 };
  const x = (i: number) => pad.l + (i * (w - pad.l - pad.r)) / (points.length - 1);
  const y = (v: number) => pad.t + ((100 - v) * (h - pad.t - pad.b)) / 100;
  const last = points.length - 1;
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`${label}: ${points.map((p) => `${p.note} ${p.value}`).join(", ")}`}>
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1" />
            <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="var(--soft)">
              {v}
            </text>
          </g>
        ))}
        <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")} fill="none" stroke="var(--link)" strokeWidth="2" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={i} className="group">
            <circle cx={x(i)} cy={y(p.value)} r="4.5" fill="var(--link)" stroke="var(--surface)" strokeWidth="2" />
            <circle cx={x(i)} cy={y(p.value)} r="14" fill="transparent">
              <title>{`${p.note}: ${p.value}`}</title>
            </circle>
            {(i === 0 || i === last) && (
              <text x={x(i)} y={y(p.value) < 26 ? y(p.value) + 18 : y(p.value) - 9} textAnchor={i === 0 ? "start" : "end"} fontSize="11.5" fontWeight="600" fill="var(--ink)">
                {p.value}
              </text>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-soft">
        <span>{points[0].at}</span>
        <span>{points[last].at}</span>
      </figcaption>
    </figure>
  );
}

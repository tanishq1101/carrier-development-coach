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

const FILL = { good: "var(--good)", warn: "var(--brass)", bad: "var(--bad)" };

/** A score as a dial. The number is always printed, and the caller puts the verdict in words beside it. */
export function ScoreDial({ score, tone = band(score), label, unit, className }: { score: number; tone?: keyof typeof FILL; label: string; unit?: string; className?: string }) {
  // Three quarters of a circle, open at the bottom. pathLength makes the whole track 100 units long.
  const arc = "M 21.72 78.28 A 40 40 0 1 1 78.28 78.28";
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`${label}: ${score} out of 100`} className={clsx("shrink-0", className ?? "size-32")}>
      <path d={arc} fill="none" stroke="var(--sunk)" strokeWidth="9" strokeLinecap="round" />
      {score > 0 && <path d={arc} fill="none" stroke={FILL[tone]} strokeWidth="9" strokeLinecap="round" pathLength={100} strokeDasharray="100 200" strokeDashoffset={100 - Math.min(100, score)} className="[animation:sweep_900ms_cubic-bezier(0.2,0.7,0.2,1)_backwards]" />}
      <text x="50" y={unit ? 46 : 52} textAnchor="middle" dominantBaseline="central" fontSize={unit ? 31 : 34} fontWeight="720" fill="var(--ink)" style={{ fontStretch: "112%", letterSpacing: "-0.04em" }}>
        {score}
      </text>
      {unit && (
        <text x="50" y="73" textAnchor="middle" fontSize="10.5" fill="var(--soft)">
          {unit}
        </text>
      )}
    </svg>
  );
}

/** One measure against its maximum. `graded` colours it by how good it is, for scores but not for plain amounts. */
export function Meter({ value, max = 100, label, className, graded }: { value: number; max?: number; label: string; className?: string; graded?: boolean }) {
  const share = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label} title={`${label}: ${value} of ${max}`} className={clsx("h-2 overflow-hidden rounded-full bg-sunk", className)}>
      <div className={clsx("h-full origin-left animate-fill rounded-full", !graded && "bg-dado dark:bg-link")} style={{ width: `${share * 100}%`, background: graded ? FILL[band(share * 100)] : undefined }} />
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

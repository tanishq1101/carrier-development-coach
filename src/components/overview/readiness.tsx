import Link from "next/link";
import { LOGO_RADII, treadPath } from "@/components/stair-glyph";
import { Meter } from "@/components/ui/charts";
import { TABS } from "@/lib/tabs";
import { STAGES, type CycleView } from "@/server/engines/cycle";

/**
 * The staircase as a chart: each tread reaches out as far as that stage's score.
 * The list beside it carries the exact numbers, so the drawing is never the only source.
 */
export function Readiness({ view, last }: { view: CycleView; last: CycleView["parts"] | null }) {
  const reach = (v: number) => 20 + (28 * v) / 100;
  return (
    <div className="grid items-start gap-8 sm:grid-cols-[minmax(0,15rem)_1fr]">
      <figure className="mx-auto w-full max-w-60 text-center sm:pt-4">
        <svg viewBox="0 0 100 100" className="w-full" aria-hidden="true">
          {STAGES.map((s, i) => (
            <g key={s}>
              <path d={treadPath(i, 17, LOGO_RADII[4])} fill="var(--sunk)" />
              {view.parts[s] !== null && <path d={treadPath(i, 17, reach(view.parts[s]))} fill={view.current === s ? "var(--brass)" : "var(--good)"} />}
            </g>
          ))}
          <text x="50" y="50.5" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="700" fill="var(--ink)">
            {view.readiness}
          </text>
        </svg>
        <figcaption className="mt-2 text-sm text-soft">
          <span className="font-semibold text-ink">{view.readiness} out of 100</span> ready. Stages you haven&rsquo;t done count as zero.
        </figcaption>
      </figure>
      <ul className="divide-y divide-line">
        {view.stages.map((s) => {
          const tab = TABS.find((t) => t.stage === s.id)!;
          const value = view.parts[s.id];
          const before = last?.[s.id];
          const change = value !== null && before != null ? value - before : null;
          return (
            <li key={s.id} className="py-3 first:pt-0 last:pb-0">
              <Link href={tab.href} className="group block">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{tab.label}</span>
                  <span className="tabular text-sm">
                    {value === null ? <span className="text-soft">Not yet</span> : <span className="font-semibold">{value}</span>}
                    {change !== null && change !== 0 && (
                      <span className={`ml-2 ${change > 0 ? "text-good" : "text-bad"}`}>
                        {change > 0 ? "up" : "down"} {Math.abs(change)}
                      </span>
                    )}
                  </span>
                </span>
                <Meter value={value ?? 0} label={tab.label} graded className="my-1.5" />
                <span className="text-xs text-soft">{s.note}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

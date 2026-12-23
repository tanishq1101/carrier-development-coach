"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useTower } from "@/components/scene/use-tower";
import type { Place, TreadState } from "@/components/scene/tower";
import { StairArt } from "@/components/ui/primitives";
import { TABS } from "@/lib/tabs";
import { STAGES, type StageStatus } from "@/server/engines/cycle";

const TREADS = 6;
const TAB = STAGES.map((id) => TABS.find((t) => t.stage === id)!);

/** Six treads a stage. A finished stage lights all six, a started one lights its share. */
function treadsFor(stages: StageStatus[]): { states: TreadState[]; at: number } {
  const now = stages.findIndex((s) => s.state === "current");
  const states = stages.flatMap((s, n): TreadState[] => {
    const lit = s.state === "done" ? TREADS : Math.round(s.progress * TREADS);
    return Array.from({ length: TREADS }, (_, k) => (k < lit ? "done" : n === now ? "now" : "open"));
  });
  const at = now < 0 ? STAGES.length * TREADS - 1 : now * TREADS + Math.min(TREADS - 1, Math.round(stages[now].progress * TREADS));
  return { states, at };
}

/** The cycle as a staircase you can walk: the ball climbs to where you are, and every flight opens its stage. */
export function ClimbHero({ stages, children }: { stages: StageStatus[]; children: ReactNode }) {
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLLIElement | null)[]>([]);
  const onPlace = useCallback((at: Place[]) => {
    const box = canvas.current;
    if (!box) return;
    at.forEach((p, i) => {
      const el = labels.current[i];
      if (!el) return;
      // Kept inside the banner, however narrow the screen.
      const half = el.offsetWidth / 2 + 8;
      const x = Math.min(box.clientWidth - half, Math.max(half, p.x));
      el.style.transform = `translate(${x.toFixed(1)}px, ${Math.max(el.offsetHeight + 8, p.y).toFixed(1)}px) translate(-50%, -100%)`;
    });
  }, []);
  const { tower, state } = useTower(canvas, { banner: true, onPlace });
  const key = stages.map((s) => `${s.state}${s.progress}`).join();

  useEffect(() => {
    if (!tower) return;
    const { states, at } = treadsFor(stages);
    tower.setTreads(states, true);
    tower.walk(Array.from({ length: at + 1 }, (_, i) => i));
    // Only a change in progress should send the ball round again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tower, key]);

  const under = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return tower?.pick(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2) ?? -1;
  };

  return (
    <header className="relative isolate mb-6 overflow-hidden rounded-lg bg-banner text-on-dado shadow-panel">
      <div aria-hidden="true" hidden={state === "none"} className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_70%_55%,#1a6654_0%,transparent_70%)]" />
      {state === "none" && <StairArt art="overview" />}
      <div className="grid lg:min-h-[33rem] lg:grid-cols-[minmax(0,24rem)_1fr]">
        <div className="relative z-10 flex flex-col p-6 sm:p-8 lg:py-10">{children}</div>
        <nav aria-label="Stages of this cycle" className={clsx("relative h-[21rem] sm:h-[27rem] lg:h-auto", state === "none" && "hidden")}>
          <canvas
            ref={canvas}
            aria-hidden="true"
            className={clsx("absolute inset-0 size-full transition-opacity duration-700", state === "ready" ? "opacity-100" : "opacity-0")}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const f = under(e);
              tower?.setHover(f);
              e.currentTarget.style.cursor = f < 0 ? "" : "pointer";
            }}
            onPointerLeave={() => tower?.setHover(-1)}
            onClick={(e) => {
              const f = under(e as unknown as PointerEvent<HTMLCanvasElement>);
              if (f >= 0) router.push(TAB[f].href);
            }}
          />
          <ol className={clsx("pointer-events-none transition-opacity delay-300 duration-500", state === "ready" ? "opacity-100" : "opacity-0")}>
            {stages.map((s, i) => (
              <li key={s.id} ref={(el) => void (labels.current[i] = el)} className="absolute left-0 top-0 will-change-transform">
                <Link
                  href={TAB[i].href}
                  onPointerEnter={() => tower?.setHover(i)}
                  onPointerLeave={() => tower?.setHover(-1)}
                  onFocus={() => tower?.setHover(i)}
                  onBlur={() => tower?.setHover(-1)}
                  className={clsx(
                    "pressable pointer-events-auto flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold shadow-[0_6px_16px_-6px_rgb(0_0_0/0.6)] sm:text-sm",
                    s.state === "current" ? "bg-brass text-[#10231d]" : s.state === "done" ? "bg-on-dado text-[#10231d]" : "bg-[#0a3329]/90 text-on-dado ring-1 ring-on-dado/35",
                  )}
                >
                  {s.state === "done" ? <Check className="size-3.5" aria-hidden="true" /> : <span className="tabular">{i + 1}</span>}
                  {TAB[i].label}
                  <span className="sr-only">{s.state === "done" ? ", done" : s.state === "current" ? ", you are here" : ", not started"}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/stair-glyph";
import type { Stairwell } from "./stairwell-scene";

/**
 * Puts the 3D stairwell beside its sections and ties the two together. Sections mark themselves
 * with data-at (0 to 1, how far up the turn they are) and data-stage.
 */
export function Climb({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");

  useEffect(() => {
    const el = root.current;
    const target = canvas.current;
    if (!el || !target) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isDark = () => document.documentElement.dataset.theme === "dark";
    let scene: Stairwell | undefined;
    let gone = false;
    const undo: (() => void)[] = [];

    const sync = (jump = false) => {
      if (!scene) return;
      const steps = [...el.querySelectorAll<HTMLElement>("[data-at]")];
      const eye = window.innerHeight * 0.5;
      const marks = steps.map((s) => {
        const box = s.getBoundingClientRect();
        return { y: box.top + box.height / 2 - eye, at: Number(s.dataset.at), stage: Number(s.dataset.stage) };
      });
      const after = marks.findIndex((m) => m.y > 0);
      let p: number;
      if (after === 0) p = marks[0].at;
      else if (after < 0) p = marks[marks.length - 1].at;
      else {
        const [a, b] = [marks[after - 1], marks[after]];
        p = a.at + ((b.at - a.at) * -a.y) / (b.y - a.y);
      }
      const nearest = marks.reduce((x, y) => (Math.abs(y.y) < Math.abs(x.y) ? y : x));
      scene.setStage(nearest.stage);
      // With reduced motion the view stays put and only the lit treads change.
      scene.setProgress(still ? 0.3 : p, jump);
    };

    import("./stairwell-scene")
      .then(({ createStairwell }) => {
        if (gone) return;
        scene = createStairwell(target, { still, dark: isDark() });
        const onScroll = () => sync();
        addEventListener("scroll", onScroll, { passive: true });
        addEventListener("resize", onScroll);
        const theme = new MutationObserver(() => scene?.setDark(isDark()));
        theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
        const seen = new IntersectionObserver(([e]) => scene?.setActive(e.isIntersecting));
        seen.observe(target);
        undo.push(() => removeEventListener("scroll", onScroll), () => removeEventListener("resize", onScroll), () => theme.disconnect(), () => seen.disconnect());
        sync(true);
        setState("ready");
      })
      .catch(() => {
        // No WebGL, or it was refused. The drawing underneath stays in place.
        if (!gone) setState("none");
      });
    return () => {
      gone = true;
      undo.forEach((f) => f());
      scene?.dispose();
    };
  }, []);

  return (
    <div ref={root} className="lg:grid lg:grid-cols-1">
      <div className="sticky top-[67px] z-10 h-[38svh] self-start overflow-hidden bg-wall lg:z-0 lg:col-start-1 lg:row-start-1 lg:h-[calc(100dvh-67px)]" aria-hidden="true">
        <div className={`absolute inset-0 grid place-items-center transition-opacity lg:left-1/2 duration-700 ${state === "ready" ? "opacity-0" : "opacity-100"}`}>
          <Logo className={`w-[min(70%,26rem)] text-dado dark:text-on-dado-soft ${state === "loading" ? "opacity-15" : ""}`} />
        </div>
        <canvas ref={canvas} className={`absolute inset-0 size-full transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"}`} />
        {/* Clears the wall behind the words, then lets go of it. */}
        <div className="absolute inset-y-0 left-0 w-[60%] bg-[linear-gradient(90deg,var(--wall)_60%,color-mix(in_srgb,var(--wall)_82%,transparent)_70%,color-mix(in_srgb,var(--wall)_34%,transparent)_85%,transparent)] max-lg:hidden" />
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-wall to-transparent lg:hidden" />
      </div>
      <div className="relative lg:pointer-events-none lg:z-10 lg:col-start-1 lg:row-start-1 lg:w-[47%] lg:[&>*]:pointer-events-auto">{children}</div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Place, Tone, Tower } from "./tower";

const isDark = () => document.documentElement.dataset.theme === "dark";

/**
 * Loads the 3D model once its canvas is near the screen and keeps it in step with the theme, the pointer
 * and what is visible. `state` is "none" when the browser has no WebGL, so the caller can show a picture.
 */
export function useTower(canvas: RefObject<HTMLCanvasElement | null>, { banner = false, onPlace }: { banner?: boolean; onPlace?: (labels: Place[]) => void } = {}) {
  const [tower, setTower] = useState<Tower | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");
  const placing = useRef(onPlace);
  useEffect(() => {
    placing.current = onPlace;
  });

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tone = (): Tone => (banner ? "banner" : isDark() ? "dark" : "light");
    let made: Tower | undefined;
    let asked = false;
    let gone = false;
    const theme = new MutationObserver(() => made?.setTone(tone()));
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const seen = new IntersectionObserver(
      ([e]) => {
        made?.setActive(e.isIntersecting);
        if (!e.isIntersecting || asked) return;
        asked = true;
        import("./tower")
          .then(({ createTower }) => {
            if (gone) return;
            made = createTower(target, { still, tone: tone(), onPlace: (labels) => placing.current?.(labels) });
            setTower(made);
            setState("ready");
          })
          .catch(() => !gone && setState("none"));
      },
      { rootMargin: "300px" },
    );
    seen.observe(target);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = target.getBoundingClientRect();
      made?.lean(Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1)));
    };
    addEventListener("pointermove", onMove, { passive: true });
    return () => {
      gone = true;
      theme.disconnect();
      seen.disconnect();
      removeEventListener("pointermove", onMove);
      made?.dispose();
    };
  }, [canvas, banner]);

  return { tower, state };
}

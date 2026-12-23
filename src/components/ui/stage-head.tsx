import clsx from "clsx";
import { Check } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import type { Step } from "@/server/engines/steps";
import { PageHead } from "./primitives";

const FACE = { done: "stair-done", now: "stair-now", later: "stair-later" };

/** The stage's steps, built as steps: each one stands higher than the last. The lit one is where to go now. */
function Stairs({ steps }: { steps: Step[] }) {
  return (
    <nav aria-label="Steps in this stage" className="relative px-4 pb-5 sm:px-8 sm:pb-0">
      <ol className="grid gap-2 md:auto-cols-fr md:grid-flow-col md:items-end md:gap-0 md:pr-4 md:pt-8">
        {steps.map((s, i) => (
          <li key={s.title} aria-current={s.state === "now" ? "step" : undefined} style={{ "--step": i } as React.CSSProperties} className={clsx("stair", FACE[s.state])}>
            <Link href={s.href} className="flex h-full items-start gap-3 px-4 py-3 md:flex-col md:gap-2 md:px-5 md:py-4">
              <span className="stair-mark grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold" aria-hidden="true">
                {s.state === "done" ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold leading-snug">
                  {s.title}
                  <span className="sr-only">{s.state === "done" ? ", done" : s.state === "now" ? ", do this now" : ", later"}</span>
                </span>
                <span className="mt-0.5 block text-sm leading-snug opacity-90">{s.detail}</span>
                {s.closes && s.state !== "done" && <span className="mt-1.5 block text-xs font-semibold">Completes this stage</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The banner of a stage: what it's for, then its steps with the real state of each. */
export function StageHead({ steps, ...props }: { steps: Step[] } & Omit<ComponentProps<typeof PageHead>, "below">) {
  return <PageHead {...props} below={<Stairs steps={steps} />} />;
}

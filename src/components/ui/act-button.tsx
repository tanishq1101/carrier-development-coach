"use client";

import type { ComponentProps, ReactNode } from "react";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "./primitives";
import { useAct } from "./toast";

type Props = Omit<ComponentProps<typeof Button>, "onClick" | "children"> & { action: () => Promise<ActionResult<unknown>>; done?: string; busy?: string; children: ReactNode };

/** Runs one server action, for pages rendered on the server. */
export function ActButton({ action, done, busy, children, disabled, ...props }: Props) {
  const { act, pending } = useAct();
  return (
    <Button disabled={disabled || pending} onClick={() => act(action, { done })} {...props}>
      {pending && busy ? busy : children}
    </Button>
  );
}

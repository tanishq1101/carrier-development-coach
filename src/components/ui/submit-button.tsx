"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./primitives";

/** The submit button of a form that has no state of its own, such as a search. */
export function SubmitButton({ busy, children, ...props }: Omit<ComponentProps<typeof Button>, "busy" | "type"> & { busy: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" busy={pending} {...props}>
      {pending ? busy : children}
    </Button>
  );
}

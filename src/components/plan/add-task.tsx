"use client";

import { useRef } from "react";
import { createTask } from "@/app/dashboard/(portal)/plan/actions";
import { Button, Field, inputStyle } from "@/components/ui/primitives";
import { useAct } from "@/components/ui/toast";

export function AddTask() {
  const form = useRef<HTMLFormElement>(null);
  const { act, pending } = useAct();
  return (
    <form
      ref={form}
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        act(() => createTask(data), { done: "Task added", then: () => form.current?.reset() });
      }}
      className="grid gap-4"
    >
      <Field label="Task" htmlFor="title">
        <input id="title" name="title" required maxLength={140} className={inputStyle} />
      </Field>
      <Field label="Details" htmlFor="detail" hint="Optional">
        <textarea id="detail" name="detail" rows={2} maxLength={600} className={inputStyle} />
      </Field>
      <Field label="Hours" htmlFor="hours">
        <input id="hours" name="hours" type="number" inputMode="decimal" min={0.5} max={200} step={0.5} defaultValue={1} required className={inputStyle} />
      </Field>
      <Button type="submit" tone="plain" busy={pending}>
        {pending ? "Adding" : "Add task"}
      </Button>
    </form>
  );
}

"use client";

import { checkSkills } from "@/app/dashboard/(portal)/skills/actions";
import { RoleInput } from "@/components/profile-form";
import { Button } from "@/components/ui/primitives";
import { useAct } from "@/components/ui/toast";

export function CheckForm({ role, again }: { role: string | null; again: boolean }) {
  const { act, pending } = useAct();
  return (
    <form action={(d) => act(() => checkSkills(String(d.get("role") ?? "")), { done: "Skills compared" })} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="grow">
        <label htmlFor="role" className="mb-1.5 block text-sm font-semibold">
          Role to compare with
        </label>
        <RoleInput id="role" name="role" value={role} required />
      </div>
      <Button type="submit" disabled={pending} className="shrink-0">
        {pending ? "Reading job ads" : again ? "Compare again" : "Compare my skills"}
      </Button>
    </form>
  );
}

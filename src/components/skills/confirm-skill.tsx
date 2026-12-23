"use client";

import { confirmSkill } from "@/app/dashboard/(portal)/skills/actions";
import { Loader } from "@/components/stair-glyph";
import { useAct } from "@/components/ui/toast";

export function ConfirmSkill({ skill, role, on }: { skill: string; role: string; on: boolean }) {
  const { act, pending } = useAct();
  return (
    <button type="button" disabled={pending} onClick={() => act(() => confirmSkill(skill, !on, role))} aria-label={on ? `Remove ${skill} from my skills` : `I have ${skill}`} aria-busy={pending || undefined} className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-link underline-offset-4 hover:underline">
      {pending && <Loader className="size-4" />}
      {pending ? "Updating" : on ? "I don't have this" : "I have this"}
    </button>
  );
}

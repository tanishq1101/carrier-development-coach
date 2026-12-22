"use client";

import { confirmSkill } from "@/app/dashboard/(portal)/skills/actions";
import { useAct } from "@/components/ui/toast";

export function ConfirmSkill({ skill, role, on }: { skill: string; role: string; on: boolean }) {
  const { act, pending } = useAct();
  return (
    <button type="button" disabled={pending} onClick={() => act(() => confirmSkill(skill, !on, role))} aria-label={on ? `Remove ${skill} from my skills` : `I have ${skill}`} className="min-h-8 rounded-md px-2 text-xs font-semibold text-link underline-offset-4 hover:underline disabled:opacity-50">
      {pending ? "Updating" : on ? "I don't have this" : "I have this"}
    </button>
  );
}

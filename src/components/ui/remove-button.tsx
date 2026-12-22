"use client";

import type { ReactNode } from "react";
import type { ActionResult } from "@/lib/action-result";
import { ConfirmButton } from "@/components/ui/dialog";
import { useAct } from "@/components/ui/toast";

export function RemoveButton({ label, title, text, action, icon, done = "Deleted", then }: { label: string; title: string; text: string; action: () => Promise<ActionResult<unknown>>; icon?: ReactNode; done?: string; then?: () => void }) {
  const { act, pending } = useAct();
  return (
    <ConfirmButton label={label} title={title} confirm="Delete" disabled={pending} icon={icon} onConfirm={() => act(action, { done, then })}>
      {text}
    </ConfirmButton>
  );
}

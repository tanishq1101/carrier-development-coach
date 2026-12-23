"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { Button } from "@/components/ui/primitives";
import { useAct } from "@/components/ui/toast";

type Outcome = { ok: boolean; message: string };

export function TestKey({ action }: { action: () => Promise<ActionResult<Outcome>> }) {
  const { act, pending } = useAct();
  const [outcome, setOutcome] = useState<Outcome>();
  const Icon = outcome?.ok ? CheckCircle2 : XCircle;
  return (
    <div className="mt-4">
      <Button tone="plain" disabled={pending} onClick={() => act(action, { then: setOutcome })}>
        {pending ? "Asking the model" : "Test the key"}
      </Button>
      <p role="status" className="mt-3 flex items-start gap-2 text-sm empty:hidden">
        {outcome && (
          <>
            <Icon className={`mt-0.5 size-4.5 shrink-0 ${outcome.ok ? "text-good" : "text-bad"}`} aria-hidden="true" />
            {outcome.message}
          </>
        )}
      </p>
    </div>
  );
}

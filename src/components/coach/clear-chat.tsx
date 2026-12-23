"use client";

import { useState } from "react";
import { ConfirmButton } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export function ClearChat() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const clear = async () => {
    setBusy(true);
    const res = await fetch("/api/coach", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      return toast("The conversation wasn't deleted. Try again.", true);
    }
    // The chat keeps its own copy, so start the page over.
    window.location.reload();
  };
  return (
    <ConfirmButton size="md" tone="plain" busy={busy} label="Delete conversation" title="Delete the whole conversation?" confirm="Delete" onConfirm={clear}>
      The coach still knows your results. Only the messages go.
    </ConfirmButton>
  );
}

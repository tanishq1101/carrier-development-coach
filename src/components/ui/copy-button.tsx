"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useToast } from "./toast";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Your browser blocked copying. Select the text and copy it yourself.", true);
    }
  };
  return (
    <button type="button" onClick={copy} className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-link hover:bg-sunk">
      {copied ? <Check className="size-3.5 animate-pop" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      {copied ? "Copied" : label}
    </button>
  );
}

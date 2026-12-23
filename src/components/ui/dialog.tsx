"use client";

import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Button } from "./primitives";

/** A button that asks before doing something that can't be undone. */
export function ConfirmButton({ label, title, children, confirm, onConfirm, disabled, busy, size = "sm", tone = "quiet", icon }: { label: string; title: string; children?: ReactNode; confirm: string; onConfirm: () => void; disabled?: boolean; busy?: boolean; size?: "sm" | "md"; tone?: "quiet" | "danger" | "plain"; icon?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button size={size} tone={tone} disabled={disabled} busy={busy} onClick={() => ref.current?.showModal()} {...(icon ? { "aria-label": label, title: label } : {})}>
        {icon ? !busy && icon : label}
      </Button>
      <dialog ref={ref} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-6 text-left text-ink">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-[1.25rem]">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-m-2 grid size-10 shrink-0 place-items-center rounded-md hover:bg-sunk">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children && <div className="mt-2 text-sm text-soft">{children}</div>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button tone="plain" onClick={() => ref.current?.close()}>
            Keep it
          </Button>
          <Button
            tone="danger"
            onClick={() => {
              ref.current?.close();
              onConfirm();
            }}
          >
            {confirm}
          </Button>
        </div>
      </dialog>
    </>
  );
}

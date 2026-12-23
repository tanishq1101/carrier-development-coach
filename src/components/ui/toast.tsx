"use client";

import { X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/action-result";

type Toast = { id: number; text: string; bad: boolean };
const Context = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(Context);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);
  const drop = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (text: string, bad = false) => {
      const id = ++next.current;
      setToasts((all) => [...all.slice(-2), { id, text, bad }]);
      setTimeout(() => drop(id), bad ? 9000 : 4500);
    },
    [drop],
  );
  return (
    <Context.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-[60] flex flex-col items-center gap-2 md:bottom-6">
        {toasts.map((t) => (
          <div key={t.id} role={t.bad ? "alert" : "status"} className={`pointer-events-auto flex animate-rise max-w-lg items-start gap-3 rounded-md px-4 py-3 text-sm shadow-lg ${t.bad ? "bg-bad-wash text-ink outline outline-bad/40" : "bg-ink text-wall"}`}>
            <span>{t.text}</span>
            <button type="button" onClick={() => drop(t.id)} aria-label="Dismiss" className="-m-1 p-1 opacity-70 hover:opacity-100">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </Context.Provider>
  );
}

/** Runs a server action, shows its error as a toast, and reports whether it's still going. */
export function useAct() {
  const toast = useToast();
  const [pending, start] = useTransition();
  const act = useMemo(
    () =>
      <T,>(action: () => Promise<ActionResult<T>>, opts: { done?: string; then?: (data: T) => void } = {}) =>
        start(async () => {
          try {
            const result = await action();
            if (!result.ok) return toast(result.error, true);
            if (opts.done) toast(opts.done);
            opts.then?.(result.data);
          } catch (err) {
            // Redirects are thrown on purpose and have to keep going.
            if (err && typeof err === "object" && "digest" in err && String(err.digest).startsWith("NEXT_")) throw err;
            toast("That didn't go through. Check your connection and try again.", true);
          }
        }),
    [toast],
  );
  return { act, pending };
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { TABS } from "@/lib/tabs";

const ACTIONS = [
  { label: "Upload a new resume", hint: "Resume", href: "/dashboard/resume#add" },
  { label: "Add a job I found", hint: "Jobs", href: "/dashboard/jobs?view=add" },
  { label: "Open my job tracker", hint: "Jobs", href: "/dashboard/jobs?view=tracker" },
  { label: "Start a mock interview", hint: "Interview", href: "/dashboard/interview" },
  { label: "Change my target role", hint: "Settings", href: "/dashboard/settings" },
];

export function CommandMenu({ open, onClose, onCoach }: { open: boolean; onClose: () => void; onCoach: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const items = useMemo(() => {
    const all = [
      ...TABS.map((t) => ({ label: t.label, hint: t.hint, run: () => router.push(t.href) })),
      ...ACTIONS.map((a) => ({ label: a.label, hint: a.hint, run: () => router.push(a.href) })),
      { label: "Ask the coach", hint: "Opens beside this page", run: onCoach },
    ];
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((i) => words.every((w) => `${i.label} ${i.hint}`.toLowerCase().includes(w)));
  }, [query, router, onCoach]);

  useEffect(() => {
    const el = dialog.current;
    if (open && !el?.open) el?.showModal();
    if (!open && el?.open) el.close();
  }, [open]);

  const pick = (i: number) => {
    const item = items[i];
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Go to"
      onClose={() => {
        setQuery("");
        setAt(0);
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-[12dvh] w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-0 text-ink"
    >
      <input
        role="combobox"
        aria-expanded="true"
        aria-controls="command-list"
        aria-activedescendant={items[at] ? `command-${at}` : undefined}
        aria-label="Type to find a tab or action"
        placeholder="Type to find a tab or action"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setAt(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setAt((n) => Math.min(items.length - 1, n + 1));
          else if (e.key === "ArrowUp") setAt((n) => Math.max(0, n - 1));
          else if (e.key === "Enter") pick(at);
          else return;
          e.preventDefault();
        }}
        className="w-full border-b border-line bg-transparent px-5 py-4 outline-none"
      />
      <ul id="command-list" role="listbox" aria-label="Results" className="max-h-[50dvh] overflow-y-auto p-2">
        {items.map((item, i) => (
          <li key={item.label} id={`command-${i}`} role="option" aria-selected={i === at} onClick={() => pick(i)} onMouseMove={() => setAt(i)} className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-md px-3 py-2.5 text-sm ${i === at ? "bg-sunk" : ""}`}>
            <span className="font-medium">{item.label}</span>
            <span className="truncate text-xs text-soft">{item.hint}</span>
          </li>
        ))}
        {!items.length && <li className="px-3 py-4 text-sm text-soft">Nothing matches. Try a tab name, such as jobs.</li>}
      </ul>
    </dialog>
  );
}

"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Loader, Logo } from "@/components/stair-glyph";
import { LoadingNote } from "@/components/ui/loading-note";
import { RichText } from "@/components/ui/rich-text";
import { useToast } from "@/components/ui/toast";
import { STARTERS, type TabId } from "@/lib/coach-starters";

type Message = { id: string; role: "user" | "coach"; content: string };

export function CoachChat({ tab, className = "" }: { tab: TabId; className?: string }) {
  const toast = useToast();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [ai, setAi] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const sent = useRef(0);

  useEffect(() => {
    let live = true;
    fetch("/api/coach")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d: { ai: boolean; messages: Message[] }) => {
        if (!live) return;
        setAi(d.ai);
        setMessages(d.messages);
      })
      .catch(() => live && setMessages([]));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setText("");
    const id = `r${++sent.current}`;
    setMessages((m) => [...(m ?? []), { id: `q${id}`, role: "user", content: q }, { id, role: "coach", content: "" }]);
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, tab }) });
      if (!res.ok || !res.body) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        const piece = part.value;
        setMessages((m) => (m ?? []).map((x) => (x.id === id ? { ...x, content: x.content + piece } : x)));
      }
    } catch (err) {
      setMessages((m) => (m ?? []).filter((x) => x.id !== id && x.id !== `q${id}`));
      setText(q);
      toast((err instanceof Error && err.message) || "The coach didn't answer. Check your connection and try again.", true);
    }
    setBusy(false);
    box.current?.focus();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void ask(text);
    }
  };

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div className="min-h-0 grow overflow-y-auto px-4 py-4 sm:px-5" aria-live="polite" aria-busy={busy}>
        {messages === null && <LoadingNote className="py-10 text-sm">Loading your conversation</LoadingNote>}
        {messages?.length === 0 && (
          <p className="max-w-[48ch] text-sm text-soft">
            Ask about anything in your account: a score, a skill, a job, an answer you gave.
            {!ai && " No AI model is connected yet, so answers come from built-in rules applied to your own results."}
          </p>
        )}
        <ul className="space-y-5">
          {messages?.map((m) =>
            m.role === "user" ? (
              <li key={m.id} className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-dado px-4 py-2.5 text-sm text-on-dado">
                {m.content}
              </li>
            ) : (
              <li key={m.id} className="grid grid-cols-[1.75rem_1fr] gap-3 text-sm">
                {m.content ? <Logo className="size-7 text-dado dark:text-on-dado-soft" /> : <Loader className="size-7 text-dado dark:text-on-dado-soft" />}
                <div className="min-w-0 pt-0.5 [overflow-wrap:anywhere]">{m.content ? <RichText text={m.content} /> : <span className="text-soft">Reading your results</span>}</div>
              </li>
            ),
          )}
        </ul>
        <div ref={end} />
      </div>
      <div className="border-t border-line p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {STARTERS[tab].map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => ask(s)} className="rounded-md border border-line px-3 py-1.5 text-left text-xs font-medium hover:border-soft disabled:opacity-50">
              {s}
            </button>
          ))}
        </div>
        <form
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(text);
          }}
          className="flex items-end gap-2"
        >
          <label htmlFor={`ask-${tab}`} className="sr-only">
            Ask the coach
          </label>
          <textarea id={`ask-${tab}`} ref={box} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} rows={2} maxLength={2000} placeholder="Ask the coach" className="field-sizing-content max-h-40 min-h-12 w-full resize-none rounded-md border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-soft" />
          <button type="submit" disabled={busy || !text.trim()} aria-label="Send" aria-busy={busy || undefined} className="grid size-12 shrink-0 place-items-center rounded-md bg-dado text-on-dado hover:bg-dado-deep disabled:not-aria-busy:opacity-50">
            {busy ? <Loader className="size-6" /> : <SendHorizontal className="size-5" aria-hidden="true" />}
          </button>
        </form>
      </div>
    </div>
  );
}

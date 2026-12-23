"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addJob, deleteJob, draftLetter, saveLetter, saveListing, saveNotes, setStatus } from "@/app/dashboard/(portal)/jobs/actions";
import { CopyButton } from "@/components/ui/copy-button";
import { Button, Field, inputStyle } from "@/components/ui/primitives";
import { RemoveButton } from "@/components/ui/remove-button";
import { SourceNote } from "@/components/ui/source-note";
import { useAct } from "@/components/ui/toast";
import { STATUS_LABEL } from "@/lib/job-status";

export function SaveButton({ id, saved }: { id: string; saved: boolean }) {
  const router = useRouter();
  const { act, pending } = useAct();
  return saved ? (
    <Button size="sm" tone="quiet" disabled>
      Saved
    </Button>
  ) : (
    <Button size="sm" busy={pending} onClick={() => act(() => saveListing(id), { then: (jobId) => router.push(`/dashboard/jobs/${jobId}`) })}>
      {pending ? "Saving" : "Save and compare"}
    </Button>
  );
}

export function StatusSelect({ id, status, title }: { id: string; status: string; title: string }) {
  const { act, pending } = useAct();
  return (
    <select aria-label={`Status of ${title}`} value={status} disabled={pending} onChange={(e) => act(() => setStatus(id, e.target.value), { done: `Moved to ${STATUS_LABEL[e.target.value].toLowerCase()}` })} className="min-h-10 rounded-md border border-line bg-surface px-3 text-sm font-semibold">
      {Object.entries(STATUS_LABEL).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  );
}

export function AddJobForm() {
  const router = useRouter();
  const { act, pending } = useAct();
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        act(() => addJob(data), { done: "Job added", then: (id) => router.push(`/dashboard/jobs/${id}`) });
      }}
      className="grid gap-5 sm:grid-cols-2"
    >
      <Field label="Job title" htmlFor="title">
        <input id="title" name="title" required maxLength={160} className={inputStyle} />
      </Field>
      <Field label="Company" htmlFor="company">
        <input id="company" name="company" required maxLength={120} className={inputStyle} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Link" htmlFor="url" hint="Optional. Starts with https://">
          <input id="url" name="url" type="url" maxLength={600} className={inputStyle} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Job description" htmlFor="description" hint="Paste all of it, requirements included.">
          <textarea id="description" name="description" required minLength={80} maxLength={20000} rows={12} className={inputStyle} />
        </Field>
      </div>
      <div>
        <Button type="submit" busy={pending}>
          {pending ? "Comparing" : "Add and compare"}
        </Button>
      </div>
    </form>
  );
}

export function Notes({ id, value }: { id: string; value: string }) {
  const [text, setText] = useState(value);
  const { act, pending } = useAct();
  return (
    <div>
      <label htmlFor="notes" className="sr-only">
        Notes
      </label>
      <textarea id="notes" value={text} onChange={(e) => setText(e.target.value)} rows={5} maxLength={5000} placeholder="Who you spoke to, what they said, when to follow up" className={inputStyle} />
      <Button size="sm" tone="plain" className="mt-2" busy={pending} disabled={text === value} onClick={() => act(() => saveNotes(id, text), { done: "Notes saved" })}>
        {pending ? "Saving" : "Save notes"}
      </Button>
    </div>
  );
}

export function CoverLetter({ id, letter, by, canDraft }: { id: string; letter: string | null; by: string | null; canDraft: boolean }) {
  const [text, setText] = useState(letter ?? "");
  const drafting = useAct();
  const saving = useAct();
  const draft = () => drafting.act(() => draftLetter(id), { done: "Draft ready", then: (t) => setText(t) });
  if (!letter && !text)
    return (
      <Button busy={drafting.pending} disabled={!canDraft} onClick={draft}>
        {drafting.pending ? "Drafting" : "Draft a letter"}
      </Button>
    );
  return (
    <div>
      <label htmlFor="letter" className="sr-only">
        Cover letter
      </label>
      <textarea id="letter" value={text} onChange={(e) => setText(e.target.value)} rows={16} maxLength={8000} className={inputStyle} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" busy={saving.pending} disabled={drafting.pending || text === letter} onClick={() => saving.act(() => saveLetter(id, text), { done: "Letter saved" })}>
          {saving.pending ? "Saving" : "Save letter"}
        </Button>
        <Button size="sm" tone="plain" busy={drafting.pending} disabled={saving.pending} onClick={draft}>
          {drafting.pending ? "Drafting" : "Draft again"}
        </Button>
        <CopyButton text={text} />
      </div>
      <div className="mt-2">
        <SourceNote by={text === letter ? by : "you"} />
        {/\[[^\]]+\]/.test(text) && <p className="mt-1 text-xs text-warn">Replace the parts in square brackets before you send it.</p>}
      </div>
    </div>
  );
}

export function RemoveJob({ id }: { id: string }) {
  const router = useRouter();
  return <RemoveButton label="Remove job" title="Remove this job?" text="Its notes and cover letter are deleted too." action={() => deleteJob(id)} done="Job removed" then={() => router.push("/dashboard/jobs?view=tracker")} />;
}

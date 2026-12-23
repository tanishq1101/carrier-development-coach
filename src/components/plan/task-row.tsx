"use client";

import { ExternalLink, Trash2 } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { deleteTask, moveTask } from "@/app/dashboard/(portal)/plan/actions";
import { Loader } from "@/components/stair-glyph";
import { RemoveButton } from "@/components/ui/remove-button";
import { useToast } from "@/components/ui/toast";

type Task = { id: string; title: string; detail: string; hours: number; status: "todo" | "doing" | "done"; source: string; link: string | null };
const SOURCE: Record<string, string> = { resume: "From your resume", skills: "From your skill check", interview: "From an interview", job: "From a job", own: "Added by you" };

export function TaskRow({ task }: { task: Task }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [status, setStatus] = useOptimistic(task.status);
  const move = (next: Task["status"]) =>
    start(async () => {
      setStatus(next);
      const result = await moveTask(task.id, next);
      if (!result.ok) toast(result.error, true);
    });
  const done = status === "done";
  return (
    <li className="grid grid-cols-[1.75rem_1fr_auto] items-start gap-x-3 py-4 first:pt-0 last:pb-0">
      {pending ? <Loader className="mt-1 size-5 text-link" /> : <input type="checkbox" checked={done} onChange={() => move(done ? "todo" : "done")} aria-label={`Done: ${task.title}`} className="mt-1 size-5 accent-dado" />}
      <div className="min-w-0">
        <p className={`font-semibold ${done ? "text-soft line-through" : ""}`}>{task.title}</p>
        {task.detail && !done && <p className="mt-1 text-sm text-soft">{task.detail}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-soft">
          <span>{SOURCE[task.source]}</span>
          {!done && (
            <button type="button" disabled={pending} onClick={() => move(status === "doing" ? "todo" : "doing")} className="min-h-7 font-semibold text-link underline-offset-4 hover:underline">
              {status === "doing" ? "Pause" : "Start"}
            </button>
          )}
          {task.link && !done && (
            <a href={task.link} target="_blank" rel="noreferrer" className="inline-flex min-h-7 items-center gap-1 font-semibold text-link underline-offset-4 hover:underline">
              Guide <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <span className="tabular text-sm text-soft">{task.hours} h</span>
        <RemoveButton label={`Delete task: ${task.title}`} title="Delete this task?" text={task.source === "own" ? "It's removed for good." : "It comes back if a later check finds the same problem."} action={() => deleteTask(task.id)} icon={<Trash2 className="size-4" aria-hidden="true" />} />
      </div>
    </li>
  );
}

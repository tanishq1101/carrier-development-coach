"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startInterview } from "@/app/dashboard/(portal)/interview/actions";
import { RoleInput } from "@/components/profile-form";
import { Button, Field, inputStyle } from "@/components/ui/primitives";
import { useAct } from "@/components/ui/toast";
import { roleTitle } from "@/server/engines/text";

type JobChoice = { id: string; title: string; company: string };

export function SetupForm({ role, jobs, jobId }: { role: string | null; jobs: JobChoice[]; jobId: string | null }) {
  const router = useRouter();
  const { act, pending } = useAct();
  const [job, setJob] = useState(jobs.some((j) => j.id === jobId) ? jobId! : "");
  const chosen = jobs.find((j) => j.id === job);
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        act(() => startInterview(data), { then: (id) => router.push(`/dashboard/interview/${id}/room`) });
      }}
      className="grid gap-6"
    >
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold">Mode</legend>
        {[
          { id: "practice", title: "Practice", text: "Feedback after every answer. Pause between questions for as long as you like." },
          { id: "secure", title: "Secure", text: "Full screen, one attempt, results at the end. Leaving the window or pasting is recorded in your report." },
        ].map((m) => (
          <label key={m.id} className="flex gap-3 rounded-lg border border-line p-4 has-checked:border-dado has-checked:bg-good-wash dark:has-checked:border-link">
            <input type="radio" name="mode" value={m.id} defaultChecked={m.id === "practice"} className="mt-1 size-4.5 shrink-0 accent-dado" />
            <span>
              <span className="block font-semibold">{m.title}</span>
              <span className="mt-0.5 block text-sm text-soft">{m.text}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        {jobs.length > 0 && (
          <div className="sm:col-span-2">
            <Field label="For a job you're tracking" htmlFor="jobId" hint="Questions then lean on what that ad asks for.">
              <select id="jobId" name="jobId" value={job} onChange={(e) => setJob(e.target.value)} className={inputStyle}>
                <option value="">No particular job</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}, {j.company}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <div className="sm:col-span-2">
          <Field label="Role" htmlFor="role">
            <RoleInput key={job} id="role" name="role" value={chosen ? roleTitle(chosen.title) : role} required />
          </Field>
        </div>
        <Field label="Questions about" htmlFor="kind">
          <select id="kind" name="kind" defaultValue="mixed" className={inputStyle}>
            <option value="mixed">A mix, like a real first round</option>
            <option value="technical">Skills for the role</option>
            <option value="behavioural">How you work with people</option>
          </select>
        </Field>
        <Field label="Length" htmlFor="count">
          <select id="count" name="count" defaultValue="5" className={inputStyle}>
            <option value="3">3 questions, about 10 minutes</option>
            <option value="5">5 questions, about 15 minutes</option>
            <option value="8">8 questions, about 25 minutes</option>
          </select>
        </Field>
      </div>
      <div>
        <Button type="submit" size="lg" busy={pending}>
          {pending ? "Preparing questions" : "Go to the interview room"}
        </Button>
      </div>
    </form>
  );
}

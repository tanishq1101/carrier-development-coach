import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { deleteInterview } from "./actions";
import { SetupForm } from "@/components/interview/setup-form";
import { History } from "@/components/ui/charts";
import { ButtonLink, Panel } from "@/components/ui/primitives";
import { RemoveButton } from "@/components/ui/remove-button";
import { StageHead } from "@/components/ui/stage-head";
import { day, plural } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { interviewSteps } from "@/server/engines/steps";
import { listInterviews } from "@/server/services/interview";
import { listJobs } from "@/server/services/jobs";
import { getProfile } from "@/server/services/profile";

export const metadata: Metadata = { title: "Interview" };

export default async function InterviewPage({ searchParams }: PageProps<"/dashboard/interview">) {
  const user = await requireUser();
  const { job } = await searchParams;
  const [profile, jobs, all] = await Promise.all([getProfile(user.id), listJobs(user.id), listInterviews(user.id)]);
  const active = all.find((i) => i.status === "active");
  const done = all.filter((i) => i.status === "completed");
  const steps = interviewSteps({ finished: done.length, best: done.length ? Math.max(...done.map((i) => i.score ?? 0)) : null, secure: done.filter((i) => i.secure).length });
  return (
    <>
      <StageHead art="interview" title="Interview" steps={steps}>
        Answer out loud or by typing, against a clock. You&rsquo;re marked on covering the point, being specific, your reasoning and your structure.
      </StageHead>
      {active && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-warn-wash px-5 py-4">
          <p className="text-sm">
            <span className="font-semibold">Your {active.role} interview is still open.</span> Starting a new one abandons it.
          </p>
          <ButtonLink href={`/dashboard/interview/${active.id}/room`} size="sm">
            Continue it
          </ButtonLink>
        </div>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel id="setup" title="Set up">
          <SetupForm role={profile.targetRole} jobs={jobs.filter((j) => j.status !== "closed").map(({ id, title, company }) => ({ id, title, company }))} jobId={typeof job === "string" ? job : null} />
        </Panel>
        <div className="grid gap-6">
          {done.length > 1 && (
            <Panel title="Your scores">
              <History points={[...done].reverse().slice(-12).map((i) => ({ at: day(i.createdAt), value: i.score ?? 0, note: `${i.role}, ${day(i.createdAt)}` }))} label="Interview scores" />
            </Panel>
          )}
          <Panel title="Past interviews">
            {done.length ? (
              <ul className="divide-y divide-line">
                {done.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <Link href={`/dashboard/interview/${i.id}`} className="min-w-0 grow">
                      <span className="block truncate text-sm font-semibold underline-offset-4 hover:underline">
                        {i.role}
                        {i.company && ` at ${i.company}`}
                      </span>
                      <span className="text-xs text-soft">
                        {day(i.createdAt)}, {plural(i.questionCount, "question")}
                        {i.secure && ", secure"}
                      </span>
                    </Link>
                    <span className="tabular font-semibold">{i.score}</span>
                    <RemoveButton label="Delete interview" title="Delete this interview?" text="Your answers and the report are removed for good." action={deleteInterview.bind(null, i.id)} icon={<Trash2 className="size-4" aria-hidden="true" />} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-soft">None yet. The first one is usually the worst, so get it out of the way here.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

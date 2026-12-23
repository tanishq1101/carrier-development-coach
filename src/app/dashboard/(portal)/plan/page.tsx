import type { Metadata } from "next";
import { AddTask } from "@/components/plan/add-task";
import { TaskRow } from "@/components/plan/task-row";
import { ButtonLink, Empty, Panel } from "@/components/ui/primitives";
import { StageHead } from "@/components/ui/stage-head";
import { plural } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { planSteps } from "@/server/engines/steps";
import { thisWeek } from "@/server/engines/week";
import { currentCycle } from "@/server/services/cycle";
import { listTasks } from "@/server/services/plan";
import { getProfile } from "@/server/services/profile";
import { latestResume } from "@/server/services/resume";

export const metadata: Metadata = { title: "Plan" };

export default async function PlanPage() {
  const user = await requireUser();
  const [tasks, profile, cycle, resume] = await Promise.all([listTasks(user.id), getProfile(user.id), currentCycle(user.id), latestResume(user.id)]);
  const open = tasks.filter((t) => t.status !== "done");
  const done = tasks.filter((t) => t.status === "done");
  const hours = Math.round(open.reduce((n, t) => n + t.hours, 0));

  const week = thisWeek(open, profile.hoursPerWeek);
  const finished = done.map((t) => t.completedAt?.getTime() ?? 0).filter((at) => at >= cycle.startedAt.getTime());
  const steps = planSteps({ total: tasks.length, done: cycle.facts.tasksDone, rescored: Boolean(resume && finished.length && resume.createdAt.getTime() > Math.max(...finished)) });
  const later = open.filter((t) => !week.includes(t));

  return (
    <>
      <StageHead art="plan" title="Plan" steps={steps} action={<ButtonLink href="/dashboard/jobs" tone="plain">Next: find jobs</ButtonLink>}>
        {open.length
          ? `${plural(open.length, "task")}, about ${plural(hours, "hour")}. At ${profile.hoursPerWeek} hours a week that's ${plural(Math.max(1, Math.ceil(hours / profile.hoursPerWeek)), "week")}.`
          : "Fixes and learning from every other tab end up here, in order."}
      </StageHead>
      <div className="grid items-start gap-6 xl:grid-cols-[1.75fr_1fr]">
        <div className="grid gap-6">
          {week.length > 0 && (
            <Panel id="week" title="This week" note="The most useful tasks that fit your hours.">
              <ul className="divide-y divide-line">{week.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
            </Panel>
          )}
          {later.length > 0 && (
            <Panel title="After that">
              <ul className="divide-y divide-line">{later.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
            </Panel>
          )}
          {!open.length && (
            <Empty title={done.length ? "Everything is done" : "No tasks yet"} action={<ButtonLink href={done.length ? "/dashboard/jobs" : "/dashboard/resume"}>{done.length ? "Find a job" : "Add resume"}</ButtonLink>}>
              {done.length ? "Upload a new resume or run another skill check to find the next things to work on." : "Score your resume and compare your skills. Whatever they find becomes a task here."}
            </Empty>
          )}
          {done.length > 0 && (
            <details className="rounded-lg border border-line bg-surface p-5 sm:p-6">
              <summary className="text-[1.125rem] font-semibold">{plural(done.length, "finished task")}</summary>
              <ul className="mt-4 divide-y divide-line">{done.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
            </details>
          )}
        </div>
        <div className="grid gap-6">
          <Panel title="Add your own">
            <AddTask />
          </Panel>
        </div>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { closeCycle } from "@/app/dashboard/actions";
import { Readiness } from "@/components/overview/readiness";
import { ProfileForm } from "@/components/profile-form";
import { StageGlyph } from "@/components/stair-glyph";
import { ActButton } from "@/components/ui/act-button";
import { History } from "@/components/ui/charts";
import { ButtonLink, PageHead, Panel } from "@/components/ui/primitives";
import { ago, day } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { STAGES } from "@/server/engines/cycle";
import { recentActivity } from "@/server/services/activity";
import { currentCycle, cycleHistory } from "@/server/services/cycle";
import { listTasks } from "@/server/services/plan";
import { getProfile } from "@/server/services/profile";

export const metadata: Metadata = { title: "Overview" };

export default async function Overview() {
  const user = await requireUser();
  const [profile, cycle, past, activity, tasks] = await Promise.all([getProfile(user.id), currentCycle(user.id), cycleHistory(user.id), recentActivity(user.id), listTasks(user.id)]);
  const { view } = cycle;

  if (!profile.targetRole) {
    return (
      <>
        <PageHead title={`Welcome, ${user.name.split(" ")[0]}. What are you aiming for?`}>Everything here is judged against one role. You can change it whenever you like.</PageHead>
        <Panel className="max-w-2xl">
          <ProfileForm values={profile} submit="Start with my resume" done="Saved. Now add your resume." />
        </Panel>
      </>
    );
  }

  const top = tasks.filter((t) => t.status !== "done").slice(0, 3);
  const last = past[0]?.snapshot ?? null;
  const climb = [...past.filter((p) => p.snapshot).reverse().map((p) => ({ at: `Cycle ${p.number}`, value: p.snapshot!.readiness, note: `Cycle ${p.number}` })), { at: "Now", value: view.readiness, note: "Now" }];

  return (
    <>
      <PageHead
        art={view.current ?? "overview"}
        title={`Cycle ${cycle.number}: ${profile.targetRole}`}
        below={
          <div className="relative grid gap-5 border-t border-on-dado/20 bg-banner/75 p-6 backdrop-blur-md sm:grid-cols-[auto_1fr_auto] sm:items-center sm:px-8">
            <StageGlyph index={view.current ? STAGES.indexOf(view.current) : 5} done className="size-14 max-sm:hidden" />
            <div>
              <h2 className="text-[1.375rem]">{view.next.title}</h2>
              <p className="mt-1 max-w-[62ch] text-sm text-on-dado/90">{view.next.detail}</p>
            </div>
            {view.complete ? (
              <ActButton tone="brass" size="lg" action={closeCycle} busy="Closing cycle" done={`Cycle ${cycle.number} closed. You're one floor up.`}>
                {view.next.action}
              </ActButton>
            ) : (
              <ButtonLink href={view.next.href} tone="brass" size="lg">
                {view.next.action}
              </ButtonLink>
            )}
          </div>
        }
      >
        Started {day(cycle.startedAt)}.{last && ` Last cycle closed at ${last.readiness}.`}
      </PageHead>

      <div className="grid items-start gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="Readiness">
          <Readiness view={view} last={last?.parts ?? null} />
        </Panel>
        <div className="grid gap-6">
          {climb.length > 1 && (
            <Panel title="Cycle by cycle">
              <History points={climb} label="Readiness at the end of each cycle" />
            </Panel>
          )}
          <Panel
            title="Top of your plan"
            action={
              top.length > 0 && (
                <Link href="/dashboard/plan" className="prose-link text-sm">
                  Open plan
                </Link>
              )
            }
          >
            {top.length ? (
              <ol className="space-y-3 text-sm">
                {top.map((t) => (
                  <li key={t.id} className="flex items-baseline justify-between gap-4">
                    <span className="font-medium">{t.title}</span>
                    <span className="tabular shrink-0 text-soft">{t.hours} h</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-soft">Tasks appear here after your resume is scored.</p>
            )}
          </Panel>
          {activity.length > 0 && (
            <Panel title="Recently">
              <ul className="space-y-3 text-sm">
                {activity.map((a) => (
                  <li key={a.id} className="flex items-baseline justify-between gap-4">
                    {a.href ? (
                      <Link href={a.href} className="min-w-0 underline-offset-4 hover:underline">
                        {a.summary}
                      </Link>
                    ) : (
                      <span className="min-w-0">{a.summary}</span>
                    )}
                    <span className="shrink-0 text-soft">{ago(a.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

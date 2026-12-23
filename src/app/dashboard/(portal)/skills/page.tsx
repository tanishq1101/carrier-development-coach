import { AlertTriangle, CheckCircle2, CircleDashed } from "lucide-react";
import type { Metadata } from "next";
import { checkSkills } from "./actions";
import { CheckForm } from "@/components/skills/check-form";
import { ConfirmSkill } from "@/components/skills/confirm-skill";
import { ActButton } from "@/components/ui/act-button";
import { History, Meter } from "@/components/ui/charts";
import { ButtonLink, Chip, Empty, Panel } from "@/components/ui/primitives";
import { StageHead } from "@/components/ui/stage-head";
import { ago, day, plural } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import type { SkillRow, SkillState, Tier } from "@/server/engines/skills-gap";
import { skillsSteps } from "@/server/engines/steps";
import { getProfile } from "@/server/services/profile";
import { latestResume } from "@/server/services/resume";
import { confirmedSkills, latestSkillCheck, skillHistory } from "@/server/services/skills";

export const metadata: Metadata = { title: "Skills" };

const STATE: Record<SkillState, { icon: typeof CheckCircle2; tint: string; label: string }> = {
  proven: { icon: CheckCircle2, tint: "text-good", label: "Proven" },
  listed: { icon: AlertTriangle, tint: "text-warn", label: "Only claimed" },
  missing: { icon: CircleDashed, tint: "text-bad", label: "Missing" },
};
const TIER: Record<Tier, { title: string; note: string }> = {
  core: { title: "Core", note: "You'll be asked about these in the first interview." },
  useful: { title: "Useful", note: "Most people in the role have several." },
  bonus: { title: "Bonus", note: "These lift your score. Missing them never lowers it." },
};

export default async function SkillsPage() {
  const user = await requireUser();
  const [check, resume, profile, confirmed, history] = await Promise.all([latestSkillCheck(user.id), latestResume(user.id), getProfile(user.id), confirmedSkills(user.id), skillHistory(user.id)]);

  const stale = Boolean(check && resume && check.resumeId !== resume.id);
  const steps = skillsSteps({ role: check?.report.role ?? profile.targetRole, hasResume: Boolean(resume), report: check?.report ?? null, stale });
  if (!resume)
    return (
      <>
        <StageHead art="skills" title="Skills" steps={steps}>
          Each skill a role needs, checked against what your resume shows you doing.
        </StageHead>
        <Empty title="Add your resume first" action={<ButtonLink href="/dashboard/resume">Add resume</ButtonLink>}>
          The comparison reads your real work, so it needs something to read.
        </Empty>
      </>
    );
  if (!check)
    return (
      <>
        <StageHead art="skills" title="Skills" steps={steps}>
          Each skill a role needs, checked against what your resume shows you doing and how often live job ads ask for it.
        </StageHead>
        <Panel id="compare" className="max-w-2xl">
          <CheckForm role={profile.targetRole} again={false} />
        </Panel>
      </>
    );

  const { report } = check;
  const mine = new Set(confirmed);
  const trend = history.filter((h) => h.role === report.role).reverse().slice(-12);
  const row = (r: SkillRow) => {
    const s = STATE[r.state];
    return (
      <li key={r.skill} className="grid grid-cols-[1.25rem_1fr] items-start gap-x-3 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[1.25rem_1fr_7.5rem]">
        <s.icon className={`mt-0.5 size-5 ${s.tint}`} aria-hidden="true" />
        <div className="min-w-0">
          <p>
            <span className="font-semibold">{r.skill}</span> <span className="text-sm text-soft">{s.label}</span>
          </p>
          {r.proof && <p className="mt-0.5 text-sm text-soft">{r.proof}</p>}
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-soft">
            {r.via && !r.proof && <span>Not written on your resume. {r.via} suggests you know it, so name it</span>}
            {r.state === "listed" && !r.proof && !r.via && <span>{mine.has(r.skill) ? "You confirmed it, but no resume line shows it" : "Named on your resume, but no line shows you using it"}</span>}
            {r.interview !== null && <span>Interviews: {r.interview} out of 100</span>}
            {(r.state === "missing" || mine.has(r.skill)) && <span className="-ml-2">{<ConfirmSkill skill={r.skill} role={report.role} on={mine.has(r.skill)} />}</span>}
          </div>
        </div>
        {r.demand !== null && (
          <div className="col-start-2 mt-1.5 text-xs text-soft sm:col-start-3 sm:mt-0.5">
            <Meter value={r.demand} label={`Share of job ads naming ${r.skill}, percent`} className="mb-1" />
            in {r.demand}% of ads
          </div>
        )}
      </li>
    );
  };

  return (
    <>
      <StageHead art="skills" title={`You fit ${report.role} at ${report.score}%`} steps={steps} action={<ButtonLink href="/dashboard/plan" tone="plain">Next: open your plan</ButtonLink>}>
        {report.counts.proven} proven, {report.counts.listed} only claimed, {report.counts.missing} missing. Checked {ago(check.createdAt)}.
      </StageHead>
      {stale && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-warn-wash px-5 py-4 text-sm">
          <p>You&rsquo;ve added a newer resume since this check.</p>
          <ActButton size="sm" action={checkSkills.bind(null, report.role)} busy="Comparing" done="Skills compared">
            Compare again
          </ActButton>
        </div>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-6">
          {(["core", "useful", "bonus"] as const).map((tier) => {
            const rows = report.rows.filter((r) => r.tier === tier);
            return rows.length ? (
              <Panel key={tier} id={tier} title={TIER[tier].title} note={TIER[tier].note}>
                <ul className="divide-y divide-line">{rows.map(row)}</ul>
              </Panel>
            ) : null;
          })}
          <p className="text-sm text-soft">
            {report.market
              ? `Demand is the share of ${plural(report.market.listings, "live listing")} for this role that name the skill, read ${day(report.market.readAt)}. The feeds lean towards remote and tech jobs, so treat it as a guide.`
              : "Too few live listings came back for this role to say how often each skill is asked for."}
          </p>
        </div>
        <div className="grid gap-6">
          <Panel id="compare" title="Compare with a role">
            <CheckForm key={report.role} role={report.role} again />
          </Panel>
          {report.path.length > 0 && (
            <Panel title="Learn in this order" note={`At ${profile.hoursPerWeek} hours a week. These are in your plan too.`}>
              <ol className="space-y-5">
                {report.path.map((step, i) => (
                  <li key={step.skill} className="grid grid-cols-[1.5rem_1fr] text-sm">
                    <span className="tabular font-semibold text-link">{i + 1}</span>
                    <div>
                      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="font-semibold">{step.skill}</span>
                        <span className="text-xs text-soft">
                          {step.hours} hours, {plural(step.weeks, "week")}
                        </span>
                      </p>
                      <p className="mt-0.5 text-soft">{step.why}</p>
                      <p className="mt-1">{step.project}</p>
                      {step.link && (
                        <a href={step.link} target="_blank" rel="noreferrer" className="prose-link mt-1 inline-block">
                          Official guide
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
          {trend.length > 1 && (
            <Panel title="Fit over time">
              <History points={trend.map((h) => ({ at: day(h.createdAt), value: h.score, note: day(h.createdAt) }))} label={`Fit for ${report.role}`} />
            </Panel>
          )}
          {report.alternatives.length > 0 && (
            <Panel title="Other roles you fit" note="From the same resume.">
              <ul className="space-y-3 text-sm">
                {report.alternatives.map((a) => (
                  <li key={a.role} className="flex items-center gap-3">
                    <span className="grow font-medium">{a.role}</span>
                    <Chip>{a.score}%</Chip>
                    <ActButton size="sm" tone="plain" action={checkSkills.bind(null, a.role)} busy="Comparing" done={`Now comparing with ${a.role}`} aria-label={`Compare with ${a.role}`}>
                      Compare
                    </ActButton>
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

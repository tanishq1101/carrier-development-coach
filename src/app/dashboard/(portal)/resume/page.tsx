import { AlertOctagon, AlertTriangle, Info, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { aiReview, removeResume } from "./actions";
import { AddResume } from "@/components/resume/add-resume";
import { RemoveButton } from "@/components/ui/remove-button";
import { ActButton } from "@/components/ui/act-button";
import { BandIcon, History, Meter, ScoreDial } from "@/components/ui/charts";
import { CopyButton } from "@/components/ui/copy-button";
import { ButtonLink, Chip, Panel } from "@/components/ui/primitives";
import { SourceNote } from "@/components/ui/source-note";
import { StageHead } from "@/components/ui/stage-head";
import { ago, day, plural } from "@/lib/format";
import { aiEnabled } from "@/server/ai";
import { requireUser } from "@/server/auth/session";
import type { AtsIssue } from "@/server/engines/ats";
import { resumeSteps } from "@/server/engines/steps";
import { latestResume, resumeVersions } from "@/server/services/resume";

export const metadata: Metadata = { title: "Resume" };

const SEVERITY: Record<AtsIssue["severity"], { icon: typeof Info; tint: string; label: string }> = {
  critical: { icon: AlertOctagon, tint: "text-bad", label: "Fix first" },
  high: { icon: AlertTriangle, tint: "text-warn", label: "Important" },
  medium: { icon: Info, tint: "text-soft", label: "Worth fixing" },
};
const VERDICT = {
  Pass: "Software will read this correctly and a recruiter has reasons to call.",
  Risk: "It gets through some systems. The fixes below decide the rest.",
  Reject: "Most systems would misread or rank this low. Start with the first fix.",
};

export default async function ResumePage() {
  const user = await requireUser();
  const [row, versions] = await Promise.all([latestResume(user.id), resumeVersions(user.id)]);
  if (!row)
    return (
      <>
        <StageHead art="resume" title="Resume" steps={resumeSteps(null)}>
          Ten checks, a score out of 100, and the exact line behind every point you lose.
        </StageHead>
        <AddResume first />
      </>
    );

  const { ats, parsed } = row;
  const weak = ats.bullets.filter((b) => b.rewrite);
  const groups = [
    { id: "readable", title: "Can software read it?", score: ats.readable },
    { id: "persuasive", title: "Does it make the case?", score: ats.persuasive },
  ] as const;

  return (
    <>
      <StageHead
        art="resume"
        title="Resume"
        steps={resumeSteps(ats)}
        action={
          <ButtonLink href="/dashboard/skills" tone="plain">
            Next: compare skills
          </ButtonLink>
        }
      >
        Version {row.version}, {row.fileName}, added {ago(row.createdAt)}.{ats.role ? ` Keywords checked for ${ats.role}.` : " Set a target role in Settings to check keywords."}
      </StageHead>

      <div className="grid items-start gap-6 xl:grid-cols-[1.75fr_1fr]">
        <div className="grid gap-6">
          <Panel>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <ScoreDial score={ats.score} label="Resume score" unit="out of 100" tone={{ Pass: "good", Risk: "warn", Reject: "bad" }[ats.verdict] as "good" | "warn" | "bad"} className="size-36" />
              <div className="max-w-[44ch]">
                <p className="flex items-center gap-2 text-[1.25rem] font-semibold">
                  <BandIcon score={ats.verdict === "Pass" ? 90 : ats.verdict === "Risk" ? 60 : 20} className="size-5" />
                  {{ Pass: "Likely to pass", Risk: "At risk", Reject: "Likely to be rejected" }[ats.verdict]}
                </p>
                <p className="mt-1 text-sm text-soft">{VERDICT[ats.verdict]}</p>
              </div>
            </div>
            <div className="mt-7 grid gap-x-10 gap-y-7 md:grid-cols-2">
              {groups.map((g) => (
                <div key={g.id}>
                  <h3 className="flex items-baseline justify-between border-b border-line pb-2 text-[1rem] [font-stretch:100%]">
                    {g.title}
                    <span className="tabular">{g.score}</span>
                  </h3>
                  <ul className="mt-3 space-y-3.5">
                    {ats.checks
                      .filter((c) => c.group === g.id)
                      .map((c) => (
                        <li key={c.id}>
                          <div className="flex justify-between gap-3 text-sm">
                            <span className="font-medium">{c.label}</span>
                            <span className="tabular text-soft">
                              {c.points} of {c.max}
                            </span>
                          </div>
                          <Meter value={c.points} max={c.max} label={c.label} graded className="my-1.5" />
                          <p className="text-xs text-soft">{c.summary}</p>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </Panel>

          <Panel id="fixes" title={ats.issues.length ? plural(ats.issues.length, "thing to fix", "things to fix") : "Nothing to fix"} note={ats.issues.length ? "Each one is already a task in your plan. It closes when a new version fixes it." : "Every check passed."}>
            <ul className="divide-y divide-line">
              {ats.issues.map((issue) => {
                const s = SEVERITY[issue.severity];
                return (
                  <li key={issue.check + issue.title} className="grid grid-cols-[1.25rem_1fr] gap-x-3 py-4 first:pt-0 last:pb-0">
                    <s.icon className={`mt-0.5 size-5 ${s.tint}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {issue.title} <span className="text-xs font-normal text-soft">{s.label}</span>
                      </p>
                      {issue.evidence && <p className="mt-1.5 break-words border-l-2 border-line pl-3 text-sm text-soft">{issue.evidence}</p>}
                      <p className="mt-1.5 text-sm">{issue.fix}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          {weak.length > 0 && (
            <Panel id="lines" title={plural(weak.length, "line to rewrite", "lines to rewrite")} note="Square brackets mark facts only you know. Fill them in with something true.">
              <ul className="divide-y divide-line">
                {weak.map((b) => (
                  <li key={b.text} className="py-4 first:pt-0 last:pb-0">
                    <p className="text-sm text-soft">{b.text}</p>
                    <p className="mt-2 border-l-2 border-brass pl-3 text-sm font-medium">{b.rewrite}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-soft">{b.problems.join(" ")}</p>
                      <CopyButton text={b.rewrite!} label="Copy rewrite" />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {(row.aiNotes || aiEnabled()) && (
            <Panel title="Read by a hiring manager" note={row.aiNotes ? undefined : "The connected AI model reads the whole resume and says what it would think in a real screen."}>
              {row.aiNotes ? (
                <div className="space-y-5 text-sm">
                  <p className="text-base">{row.aiNotes.verdict}</p>
                  <div>
                    <p className="font-semibold">A summary for the top of the page</p>
                    <p className="mt-1.5 border-l-2 border-brass pl-3">{row.aiNotes.summary}</p>
                    <CopyButton text={row.aiNotes.summary} label="Copy summary" />
                  </div>
                  {row.aiNotes.missing.length > 0 && <NoteList title="What they'd look for and not find" items={row.aiNotes.missing} />}
                  {row.aiNotes.rewrites.map((r) => (
                    <div key={r.before}>
                      <p className="text-soft">{r.before}</p>
                      <p className="mt-1.5 border-l-2 border-brass pl-3 font-medium">{r.after}</p>
                      <p className="mt-1 text-xs text-soft">{r.why}</p>
                    </div>
                  ))}
                  <SourceNote by="ai" />
                </div>
              ) : (
                <ActButton action={aiReview.bind(null, row.id)} busy="Reading, about 20 seconds" done="Review ready">
                  Get the review
                </ActButton>
              )}
            </Panel>
          )}
        </div>

        <div className="grid gap-6">
          <Panel title="Add a new version">
            <AddResume first={false} />
          </Panel>
          {versions.length > 1 && (
            <Panel title="Score by version">
              <History points={[...versions].reverse().slice(-12).map((v) => ({ at: day(v.createdAt), value: v.atsScore, note: `Version ${v.version}` }))} label="Resume score" />
            </Panel>
          )}
          {ats.role && (
            <Panel title="Keywords" note={`For ${ats.role}`}>
              {ats.keywords.missing.length > 0 && (
                <>
                  <p className="mb-2 text-sm font-semibold">Missing</p>
                  <ul className="mb-4 flex flex-wrap gap-1.5">
                    {ats.keywords.missing.map((k) => (
                      <li key={k}>
                        <Chip kind="bad">{k}</Chip>
                      </li>
                    ))}
                  </ul>
                  <p className="mb-5 text-xs text-soft">Add only the ones you can back up. Listing a skill you don&rsquo;t have costs more in the interview than it gains here.</p>
                </>
              )}
              <p className="mb-2 text-sm font-semibold">Found</p>
              {ats.keywords.found.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {ats.keywords.found.map((k) => (
                    <li key={k}>
                      <Chip kind="good">{k}</Chip>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-soft">None yet.</p>
              )}
            </Panel>
          )}
          <Panel title="What the software saw" note="If something here is wrong or missing, a real system will get it wrong too.">
            <dl className="grid gap-3 text-sm">
              {(
                [
                  ["Name", parsed.contact.name],
                  ["Email", parsed.contact.email],
                  ["Phone", parsed.contact.phone],
                  ["Location", parsed.contact.location],
                  ["Experience", parsed.experience.map((e) => [e.title, e.org].filter(Boolean).join(", ")).join("\n") || null],
                  ["Education", parsed.education.map((e) => [e.degree, e.school].filter(Boolean).join(", ")).join("\n") || null],
                  ["Skills", parsed.skills.length ? parsed.skills.map((s) => s.name).join(", ") : null],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-soft">{k}</dt>
                  <dd className={`whitespace-pre-line break-words ${v ? "" : "text-bad"}`}>{v ?? "Not found"}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel title="Versions">
            <ul className="divide-y divide-line text-sm">
              {versions.map((v) => (
                <li key={v.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="min-w-0 grow">
                    <span className="block truncate font-medium">{v.fileName}</span>
                    <span className="text-xs text-soft">
                      Version {v.version}, {day(v.createdAt)}
                    </span>
                  </span>
                  <span className="tabular font-semibold">{v.atsScore}</span>
                  <RemoveButton label={`Delete version ${v.version}`} title={`Delete version ${v.version}?`} text="Its text and score are removed for good. Your plan and jobs stay." action={removeResume.bind(null, v.id)} icon={<Trash2 className="size-4" aria-hidden="true" />} />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

function NoteList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 marker:text-brass">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

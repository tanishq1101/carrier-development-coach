"use client";

import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { draftPortfolio, publish, savePortfolio, saveSlug } from "@/app/dashboard/(portal)/portfolio/actions";
import { CopyButton } from "@/components/ui/copy-button";
import { ConfirmButton } from "@/components/ui/dialog";
import { Button, Field, Panel, inputStyle } from "@/components/ui/primitives";
import { useAct } from "@/components/ui/toast";
import type { PortfolioContent } from "@/server/engines/portfolio";
import { PortfolioView } from "./view";

type Entry = PortfolioContent["projects"][number];

export function PortfolioEditor({ initial, slug, published, origin }: { initial: PortfolioContent; slug: string; published: boolean; origin: string }) {
  const [c, setC] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [address, setAddress] = useState(slug);
  const [preview, setPreview] = useState(false);
  const saving = useAct();
  const publishing = useAct();
  const renaming = useAct();
  const rebuilding = useAct();
  const pending = saving.pending || publishing.pending || renaming.pending || rebuilding.pending;
  const set = <K extends keyof PortfolioContent>(key: K, value: PortfolioContent[K]) => setC((x) => ({ ...x, [key]: value }));
  const changed = c !== saved;
  const url = `${origin}/p/${slug}`;

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1.75fr_1fr]">
      <div className="grid min-w-0 gap-6">
        <div className="flex gap-2">
          <Button tone={preview ? "plain" : "primary"} size="sm" aria-pressed={!preview} onClick={() => setPreview(false)}>
            Edit
          </Button>
          <Button tone={preview ? "primary" : "plain"} size="sm" aria-pressed={preview} onClick={() => setPreview(true)}>
            Preview
          </Button>
        </div>
        {preview ? (
          <div className="overflow-hidden rounded-lg border border-line bg-wall">
            <PortfolioView content={{ ...c, email: c.showEmail ? c.email : null }} />
          </div>
        ) : (
          <>
            <Panel title="Top of the page">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" htmlFor="p-name">
                  <input id="p-name" value={c.name} maxLength={80} onChange={(e) => set("name", e.target.value)} className={inputStyle} />
                </Field>
                <Field label="Headline" htmlFor="p-headline">
                  <input id="p-headline" value={c.headline} maxLength={120} onChange={(e) => set("headline", e.target.value)} className={inputStyle} />
                </Field>
                <Field label="Location" htmlFor="p-location">
                  <input id="p-location" value={c.location ?? ""} maxLength={80} onChange={(e) => set("location", e.target.value || null)} className={inputStyle} />
                </Field>
                <Field label="Email" htmlFor="p-email">
                  <input id="p-email" type="email" value={c.email ?? ""} maxLength={160} onChange={(e) => set("email", e.target.value || null)} className={inputStyle} />
                </Field>
                <label className="flex items-center gap-3 text-sm font-semibold sm:col-span-2">
                  <input type="checkbox" checked={c.showEmail} onChange={(e) => set("showEmail", e.target.checked)} className="size-5 accent-dado" />
                  Show my email on the public page
                </label>
                <div className="sm:col-span-2">
                  <Field label="About" htmlFor="p-about" hint="Two or three sentences: what you do, for whom, and one result.">
                    <textarea id="p-about" rows={4} value={c.about} maxLength={1200} onChange={(e) => set("about", e.target.value)} className={inputStyle} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Skills" htmlFor="p-skills" hint="Separate them with commas. Up to 30.">
                    <input id="p-skills" defaultValue={c.skills.join(", ")} onChange={(e) => set("skills", e.target.value.split(",").map((s) => s.trim().slice(0, 60)).filter(Boolean).slice(0, 30))} className={inputStyle} />
                  </Field>
                </div>
              </div>
            </Panel>
            <Panel
              title="Links"
              action={
                c.links.length < 8 && (
                  <Button size="sm" tone="plain" onClick={() => set("links", [...c.links, { label: "", url: "https://" }])}>
                    <Plus className="size-4" aria-hidden="true" /> Add link
                  </Button>
                )
              }
            >
              {c.links.length ? (
                <ul className="grid gap-3">
                  {c.links.map((l, i) => {
                    const edit = (patch: Partial<typeof l>) => set("links", c.links.map((x, k) => (k === i ? { ...x, ...patch } : x)));
                    return (
                      <li key={i} className="grid grid-cols-[1fr_1.8fr_auto] gap-2">
                        <input aria-label={`Link ${i + 1} name`} placeholder="Name" value={l.label} maxLength={40} onChange={(e) => edit({ label: e.target.value })} className={inputStyle} />
                        <input aria-label={`Link ${i + 1} address`} type="url" value={l.url} maxLength={300} onChange={(e) => edit({ url: e.target.value })} className={inputStyle} />
                        <Button tone="quiet" aria-label={`Remove link ${i + 1}`} onClick={() => set("links", c.links.filter((_, k) => k !== i))}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-soft">Add your GitHub, LinkedIn or anything live you&rsquo;ve built.</p>
              )}
            </Panel>
            <Entries title="Projects" items={c.projects} onChange={(v) => set("projects", v)} />
            <Entries title="Experience" items={c.experience} onChange={(v) => set("experience", v)} />
          </>
        )}
      </div>

      <div className="grid gap-6 xl:sticky xl:top-20">
        <Panel title={published ? "Live" : "Private"} note={published ? "Anyone with the link can open it." : "Only you can see this until you publish."}>
          <div className="grid gap-3">
            <Button busy={saving.pending} disabled={pending || !changed} onClick={() => saving.act(() => savePortfolio(c), { done: "Saved", then: () => setSaved(c) })}>
              {saving.pending ? "Saving" : changed ? "Save changes" : "All changes saved"}
            </Button>
            {published ? (
              <Button tone="plain" busy={publishing.pending} disabled={pending} onClick={() => publishing.act(() => publish(false), { done: "Unpublished. The link no longer works." })}>
                {publishing.pending ? "Unpublishing" : "Unpublish"}
              </Button>
            ) : (
              <Button tone="brass" busy={publishing.pending} disabled={pending || changed} onClick={() => publishing.act(() => publish(true), { done: "Published" })}>
                {publishing.pending ? "Publishing" : changed ? "Save before publishing" : "Publish"}
              </Button>
            )}
            {published && (
              <p className="break-all text-sm">
                <a href={`/p/${slug}`} target="_blank" className="prose-link inline-flex items-center gap-1">
                  {url} <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
                <CopyButton text={url} label="Copy link" />
              </p>
            )}
          </div>
        </Panel>
        <Panel title="Address">
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              renaming.act(() => saveSlug(address), { done: "Address changed. The old link stops working.", then: (s) => setAddress(s) });
            }}
            className="grid gap-3"
          >
            <Field label="Ends with" htmlFor="slug" hint="Letters, numbers and dashes.">
              <input id="slug" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={60} className={inputStyle} />
            </Field>
            <Button type="submit" tone="plain" size="sm" busy={renaming.pending} disabled={pending || address === slug}>
              {renaming.pending ? "Changing" : "Change address"}
            </Button>
          </form>
        </Panel>
        <Panel title="Start over from your resume">
          <p className="mb-3 text-sm text-soft">Rebuilds this page from your latest resume.</p>
          <ConfirmButton
            label="Rebuild from resume"
            title="Replace this page?"
            confirm="Replace"
            tone="plain"
            busy={rebuilding.pending}
            disabled={pending}
            onConfirm={() => rebuilding.act(draftPortfolio, { done: "Rebuilt from your resume", then: () => window.location.reload() })}
          >
            Everything you edited here is overwritten.
          </ConfirmButton>
        </Panel>
      </div>
    </div>
  );
}

function Entries({ title, items, onChange }: { title: string; items: Entry[]; onChange: (v: Entry[]) => void }) {
  const edit = (i: number, patch: Partial<Entry>) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const one = title.replace(/s$/, "").toLowerCase();
  return (
    <Panel
      title={title}
      action={
        items.length < 10 && (
          <Button size="sm" tone="plain" onClick={() => onChange([{ title: "", org: "", when: null, points: [] }, ...items])}>
            <Plus className="size-4" aria-hidden="true" /> Add {one}
          </Button>
        )
      }
    >
      <ul className="divide-y divide-line">
        {items.map((e, i) => (
          <li key={i} className="grid gap-3 py-5 first:pt-0 last:pb-0 sm:grid-cols-[1.2fr_1fr_1.25fr_auto]">
            <input aria-label={`${title} ${i + 1} title`} placeholder="Title" value={e.title} maxLength={120} onChange={(x) => edit(i, { title: x.target.value })} className={inputStyle} />
            <input aria-label={`${title} ${i + 1} organisation`} placeholder="Where" value={e.org} maxLength={120} onChange={(x) => edit(i, { org: x.target.value })} className={inputStyle} />
            <input aria-label={`${title} ${i + 1} dates`} placeholder="When" value={e.when ?? ""} maxLength={60} onChange={(x) => edit(i, { when: x.target.value || null })} className={inputStyle} />
            <Button tone="quiet" aria-label={`Remove ${one} ${i + 1}`} onClick={() => onChange(items.filter((_, k) => k !== i))}>
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
            <textarea
              aria-label={`${title} ${i + 1} points, one per line`}
              placeholder="One point per line"
              rows={Math.max(2, e.points.length + 1)}
              defaultValue={e.points.join("\n")}
              onChange={(x) => edit(i, { points: x.target.value.split("\n").map((p) => p.trim().slice(0, 400)).filter(Boolean).slice(0, 6) })}
              className={`${inputStyle} sm:col-span-4`}
            />
          </li>
        ))}
        {!items.length && <li className="text-sm text-soft">None yet.</li>}
      </ul>
    </Panel>
  );
}

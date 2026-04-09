"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Globe,
  ChevronRight,
  ArrowLeft,
  ExternalLink,
  Loader2,
  RefreshCw,
  Maximize2,
  Sparkles,
  CheckCircle2,
  Shield,
  Lightbulb,
  Mic,
} from "lucide-react";

const LIVE_URL = "https://portfolio-main-sigma-blond.vercel.app";

const journeySteps = [
  { step: 1, icon: Shield,   name: "Resume Analysed",    color: "#ffb783" },
  { step: 2, icon: Lightbulb, name: "Skills Identified",  color: "#10b981" },
  { step: 3, icon: Mic,      name: "Interview Practiced", color: "#f59e0b" },
  { step: 4, icon: Globe,    name: "Portfolio Live!",     color: "#8083ff" },
];

export default function PortfolioPage() {
  const [loading, setLoading]           = useState(true);
  const [key, setKey]                   = useState(0);
  const visitedStepsJson = useSyncExternalStore(
    () => () => {},
    () => {
      if (typeof window === "undefined") return "[]";
      return localStorage.getItem("cdc_visited_steps") || "[]";
    },
    () => "[]"
  );

  const visitedSteps = useMemo(() => {
    try {
      const stored = JSON.parse(visitedStepsJson) as number[];
      return new Set([...(Array.isArray(stored) ? stored : []), 4]);
    } catch {
      return new Set([4]);
    }
  }, [visitedStepsJson]);

  useEffect(() => {
    const normalized = JSON.stringify(Array.from(visitedSteps).sort((a, b) => a - b));
    if (localStorage.getItem("cdc_visited_steps") !== normalized) {
      localStorage.setItem("cdc_visited_steps", normalized);
    }
  }, [visitedSteps]);

  const allComplete = [1, 2, 3, 4].every((s) => visitedSteps.has(s));

  return (
    <div className="flex flex-col h-full space-y-4 max-w-[1200px] mx-auto">

      {/* ── Breadcrumb ───────────────────────────── */}
      <div className="flex items-center gap-2 text-sm text-on-surface-variant">
        <Link href="/dashboard" className="hover:text-on-surface transition-colors">Pipeline</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-on-surface font-medium">Portfolio Website</span>
      </div>

      {/* ── Journey Summary Banner (theme-aware) ── */}
      {allComplete && (
        <div
          className="card relative overflow-hidden py-5"
          style={{
            background: "linear-gradient(135deg, color-mix(in srgb, var(--primary) 12%, var(--surface)) 0%, var(--surface-low) 100%)",
            border: "1px solid color-mix(in srgb, var(--primary) 20%, transparent)",
          }}
        >
          {/* Accent glow */}
          <div
            className="absolute top-0 right-0 w-48 h-48 rounded-full blur-[70px] pointer-events-none"
            style={{ background: "color-mix(in srgb, var(--primary) 8%, transparent)" }}
          />
          <div className="relative z-10 flex items-center gap-4 flex-wrap">
            <Sparkles className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
            <div className="flex-1">
              <p className="text-on-surface font-bold">🎉 Pipeline Complete! All tools finished.</p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                You&apos;ve gone from resume to portfolio — you&apos;re ready to land that job!
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {journeySteps.map((s) => (
                <div key={s.step} className="flex items-center gap-1.5">
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ background: `${s.color}15` }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" style={{ color: s.color }} />
                  </div>
                  <span className="text-xs text-on-surface-variant hidden md:block">{s.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Header Strip ─────────────────────────── */}
      <div className="card flex flex-col md:flex-row md:items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#8083ff]/12 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5 text-[#8083ff]" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#8083ff] bg-[#8083ff]/10 px-2 py-0.5 rounded-full">
                Present
              </span>
            </div>
            <h1 className="text-lg font-bold text-on-surface">Portfolio Website</h1>
            <p className="text-xs text-on-surface-variant">
              Showcase your skills, projects, and career achievements to the world.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto">
          <button
            onClick={() => { setLoading(true); setKey((k) => k + 1); }}
            className="btn-ghost text-xs flex items-center gap-1.5 px-3 py-2"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reload
          </button>
          <a
            href={LIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost text-xs flex items-center gap-1.5 px-3 py-2"
          >
            <Maximize2 className="w-3.5 h-3.5" /> Full Screen
          </a>
        </div>
      </div>

      {/* ── Iframe ───────────────────────────────── */}
      <div className="iframe-container flex-1 min-h-[72vh] relative">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface z-10 rounded-xl gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#8083ff]/10 flex items-center justify-center">
              <Globe className="w-7 h-7 text-[#8083ff]" />
            </div>
            <div className="flex items-center gap-2 text-on-surface-variant">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Loading Portfolio…</span>
            </div>
          </div>
        )}
        <iframe
          key={key}
          src={LIVE_URL}
          title="Portfolio Website"
          className="w-full min-h-[72vh] border-none"
          onLoad={() => setLoading(false)}
          allow="clipboard-read; clipboard-write"
        />
      </div>

      {/* ── Footer Nav ───────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
        <Link href="/dashboard/interview" className="btn-ghost text-sm flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Mock Interviewer
        </Link>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <a
            href={LIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost text-sm flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" /> Open in New Tab
          </a>
          <Link href="/dashboard" className="btn-primary text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Back to Pipeline
          </Link>
        </div>
      </div>
    </div>
  );
}

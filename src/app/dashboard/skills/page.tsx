"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Lightbulb,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Loader2,
  RefreshCw,
  Maximize2,
} from "lucide-react";

const LIVE_URL = "https://skill-suggester-client.vercel.app";

export default function SkillsPage() {
  const [loading, setLoading] = useState(true);
  const [key, setKey] = useState(0);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("cdc_visited_steps") || "[]");
      if (!stored.includes(2)) {
        localStorage.setItem("cdc_visited_steps", JSON.stringify([...stored, 2]));
      }
    } catch { /* ignore */ }
  }, []);

  return (
    <div className="flex flex-col h-full space-y-4 max-w-[1200px] mx-auto">

      {/* ── Breadcrumb ───────────────────────────── */}
      <div className="flex items-center gap-2 text-sm text-on-surface-variant">
        <Link href="/dashboard" className="hover:text-on-surface transition-colors">Pipeline</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-on-surface font-medium">Skill Suggester</span>
      </div>

      {/* ── Header Strip ─────────────────────────── */}
      <div className="card flex flex-col md:flex-row md:items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#10b981]/12 flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5 text-[#10b981]" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 rounded-full">
                Upskill
              </span>
            </div>
            <h1 className="text-lg font-bold text-on-surface">Skill Suggester</h1>
            <p className="text-xs text-on-surface-variant">
              Discover skill gaps, salary benchmarks, and personalized learning roadmaps.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto">
          <button
            onClick={() => { setLoading(true); setKey(k => k + 1); }}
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
          <Link
            href="/dashboard/interview"
            className="btn-primary text-xs flex items-center gap-1.5 px-4 py-2"
          >
            Mock Interview <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* ── Iframe ───────────────────────────────── */}
      <div className="iframe-container flex-1 min-h-[72vh] relative">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-surface z-10 rounded-xl gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#10b981]/10 flex items-center justify-center">
              <Lightbulb className="w-7 h-7 text-[#10b981]" />
            </div>
            <div className="flex items-center gap-2 text-on-surface-variant">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Loading Skill Suggester…</span>
            </div>
          </div>
        )}
        <iframe
          key={key}
          src={LIVE_URL}
          title="Skill Suggester"
          className="w-full min-h-[72vh] border-none"
          onLoad={() => setLoading(false)}
          allow="clipboard-read; clipboard-write"
        />
      </div>

      {/* ── Footer Nav ───────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
        <Link href="/dashboard/bias" className="btn-ghost text-sm flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Resume Analyser
        </Link>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <a href={LIVE_URL} target="_blank" rel="noopener noreferrer"
            className="btn-ghost text-sm flex items-center gap-2">
            <ExternalLink className="w-4 h-4" /> Open in New Tab
          </a>
          <Link href="/dashboard/interview"
            className="btn-primary text-sm flex items-center gap-2">
            Continue to Mock Interview <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

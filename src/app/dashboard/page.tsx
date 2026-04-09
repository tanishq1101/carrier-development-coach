"use client";

import Link from "next/link";
import {
  Shield,
  Lightbulb,
  Mic,
  Globe,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  Zap,
  Clock,
  ExternalLink,
  Play,
} from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";

/* ── Live Vercel URLs ─────────────────────────────── */
const LIVE_URLS = {
  1: "https://resume-analyser-client-sage.vercel.app",
  2: "https://skill-suggester-client.vercel.app",
  3: "https://mock-interviewer-client.vercel.app",
  4: "https://portfolio-main-sigma-blond.vercel.app",
};

/* ── Pipeline Step Data ─────────────────────────── */
const pipelineSteps = [
  {
    step: 1,
    icon: Shield,
    name: "Resume Analyser",
    subtitle: "Diagnose your current resume",
    description:
      "Upload your resume and a target job description. Our AI analysed it for bias markers, ATS compatibility, content quality, and suggests improvements.",
    color: "#ffb783",
    href: "/dashboard/bias",
    tag: "DIAGNOSE",
    features: ["Bias Detection", "ATS Scoring", "Content Analysis", "Improvement Suggestions"],
  },
  {
    step: 2,
    icon: Lightbulb,
    name: "Skill Suggester",
    subtitle: "Bridge your skill gaps",
    description:
      "Select your industry and target role. See which skills you already have, which you need, plus salary benchmarks, certifications, and learning roadmaps.",
    color: "#10b981",
    href: "/dashboard/skills",
    tag: "UPSKILL",
    features: ["Skill Gap Analysis", "Salary Benchmarks", "Learning Roadmaps", "Certifications"],
  },
  {
    step: 3,
    icon: Mic,
    name: "Mock Interviewer",
    subtitle: "Practice & prove your skills",
    description:
      "Set up a mock interview for your target role. Get AI-generated questions, respond in real-time, and receive instant scored feedback.",
    color: "#f59e0b",
    href: "/dashboard/interview",
    tag: "PRACTICE",
    features: ["AI Questions", "Real-Time Sessions", "Scored Feedback", "Session History"],
  },
  {
    step: 4,
    icon: Globe,
    name: "Portfolio Website",
    subtitle: "Present yourself to the world",
    description:
      "Showcase your skills, projects, and achievements through a professional, live-deployed portfolio website. The culmination of your career journey.",
    color: "#8083ff",
    href: "/dashboard/portfolio",
    tag: "PRESENT",
    features: ["Project Showcase", "Skills Display", "Contact Form", "Admin Panel"],
  },
];

/* ── Pipeline Card Component ────────────────────── */
function PipelineCard({
  step,
  isVisited,
}: {
  step: (typeof pipelineSteps)[0];
  isVisited: boolean;
}) {
  return (
    <div className="card group cursor-pointer relative overflow-hidden flex flex-col">
      {/* Glow top-right */}
      <div
        className="absolute top-0 right-0 w-40 h-40 rounded-full blur-[70px] opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: `${step.color}12` }}
      />

      {/* Status badge */}
      {isVisited && (
        <div className="absolute top-3 right-3 flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
          style={{ background: `${step.color}15`, color: step.color }}>
          <CheckCircle2 className="w-2.5 h-2.5" /> Visited
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
            style={{ background: `${step.color}12` }}
          >
            <step.icon className="w-5 h-5" style={{ color: step.color }} />
          </div>
          <div>
            <span
              className="text-[9px] font-bold uppercase tracking-[0.15em] block mb-0.5"
              style={{ color: step.color }}
            >
              {step.tag}
            </span>
            <h3 className="text-on-surface font-bold text-base">{step.name}</h3>
            <p className="text-xs text-on-surface-variant">{step.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-on-surface-variant leading-relaxed mb-4 relative z-10 flex-1">
        {step.description}
      </p>

      {/* Feature Tags */}
      <div className="flex flex-wrap gap-1.5 relative z-10 mb-4">
        {step.features.map((f) => (
          <span
            key={f}
            className="text-[10px] font-medium px-2 py-0.5 rounded-full border"
            style={{
              color: step.color,
              borderColor: `${step.color}20`,
              background: `${step.color}08`,
            }}
          >
            {f}
          </span>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2 relative z-10 mt-auto">
        <Link
          href={step.href}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all"
          style={{
            background: `${step.color}12`,
            color: step.color,
            border: `1px solid ${step.color}20`,
          }}
        >
          <Play className="w-3.5 h-3.5" />
          {isVisited ? "Revisit" : "Launch"}
        </Link>
        <a
          href={LIVE_URLS[step.step as keyof typeof LIVE_URLS]}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-on-surface-variant hover:text-on-surface border border-outline-variant/15 hover:border-outline-variant/30 transition-all"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open
        </a>
      </div>
    </div>
  );
}

/* ── Main Dashboard Page ─────────────────────── */
export default function DashboardPage() {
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
      return new Set(JSON.parse(visitedStepsJson) as number[]);
    } catch {
      return new Set<number>();
    }
  }, [visitedStepsJson]);

  const visitedCount = visitedSteps.size;
  const progressPct = Math.round((visitedCount / 4) * 100);

  return (
    <div className="max-w-[1200px] mx-auto space-y-7">

      {/* ── Welcome Banner ───────────────────────── */}
      <div className="card relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-primary-dim/6 blur-[90px]" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="text-label text-primary">Career Development Pipeline</span>
            </div>
            <h1 className="text-2xl font-bold text-on-surface mb-2">
              Welcome to Career<span className="text-primary">CDC</span>
            </h1>
            <p className="text-on-surface-variant max-w-2xl leading-relaxed">
              Follow the pipeline below. Each tool builds on the previous — from diagnosing
              your resume to presenting yourself with a stunning portfolio.
            </p>
          </div>
          <div className="shrink-0 text-center">
            <div className="text-4xl font-extrabold text-on-surface">
              {visitedCount}<span className="text-on-surface-variant text-2xl">/4</span>
            </div>
            <p className="text-xs text-on-surface-variant mt-1">Tools Visited</p>
          </div>
        </div>
      </div>

      {/* ── Pipeline Progress Bar ────────────────── */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-label text-on-surface-variant">Your Pipeline Progress</h2>
          <span className="text-xs font-semibold text-on-surface-variant">{progressPct}% Complete</span>
        </div>

        {/* Progress track */}
        <div className="h-2 bg-surface-lowest rounded-full mb-6 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${progressPct}%`,
              background: "linear-gradient(to right, #ffb783, #10b981, #f59e0b, #8083ff)",
            }}
          />
        </div>

        {/* Step indicators */}
        <div className="flex items-center">
          {pipelineSteps.map((step, i) => {
            const isVisited = visitedSteps.has(step.step);
            return (
              <div key={step.step} className="flex items-center flex-1 last:flex-none">
                <Link href={step.href} className="flex flex-col items-center group">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all group-hover:scale-110"
                    style={{
                      borderColor: isVisited ? step.color : `${step.color}30`,
                      background: isVisited ? `${step.color}20` : `${step.color}08`,
                    }}
                  >
                    {isVisited ? (
                      <CheckCircle2 className="w-4 h-4" style={{ color: step.color }} />
                    ) : (
                      <step.icon className="w-4 h-4" style={{ color: `${step.color}70` }} />
                    )}
                  </div>
                  <span className="text-[10px] font-semibold mt-2 text-on-surface-variant whitespace-nowrap group-hover:text-on-surface transition-colors">
                    {step.name}
                  </span>
                </Link>

                {i < pipelineSteps.length - 1 && (
                  <div className="flex-1 h-[2px] mx-2 rounded-full" style={{
                    background: visitedSteps.has(step.step)
                      ? `linear-gradient(to right, ${step.color}60, ${pipelineSteps[i + 1].color}30)`
                      : `linear-gradient(to right, ${step.color}20, ${pipelineSteps[i + 1].color}10)`,
                  }} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Pipeline Step Cards ──────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {pipelineSteps.map((step) => (
          <PipelineCard
            key={step.step}
            step={step}
            isVisited={visitedSteps.has(step.step)}
          />
        ))}
      </div>

      {/* ── Quick Info ────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card text-center">
          <Zap className="w-6 h-6 text-tertiary mx-auto mb-3" />
          <p className="text-2xl font-bold text-on-surface">4</p>
          <p className="text-label text-on-surface-variant mt-1">Pipeline Tools</p>
        </div>
        <div className="card text-center">
          <TrendingUp className="w-6 h-6 text-success mx-auto mb-3" />
          <p className="text-2xl font-bold text-on-surface">AI-Powered</p>
          <p className="text-label text-on-surface-variant mt-1">Groq + Gemini</p>
        </div>
        <div className="card text-center">
          <Clock className="w-6 h-6 text-primary mx-auto mb-3" />
          <p className="text-2xl font-bold text-on-surface">~30 min</p>
          <p className="text-label text-on-surface-variant mt-1">Full Pipeline</p>
        </div>
      </div>
    </div>
  );
}

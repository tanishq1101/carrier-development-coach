"use client";

import { FileText, Upload, Sparkles, Download, Plus, Star, MoreVertical } from "lucide-react";

const resumes = [
  {
    id: 1,
    title: "Senior Frontend Engineer",
    lastEdited: "2 hours ago",
    score: 92,
    status: "Optimized",
  },
  {
    id: 2,
    title: "Full-Stack Developer",
    lastEdited: "3 days ago",
    score: 78,
    status: "Needs Review",
  },
  {
    id: 3,
    title: "Product Manager",
    lastEdited: "1 week ago",
    score: 65,
    status: "Draft",
  },
];

const statusColors: Record<string, string> = {
  Optimized: "#10b981",
  "Needs Review": "#f59e0b",
  Draft: "#908fa0",
};

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 85 ? "#10b981" : score >= 70 ? "#f59e0b" : "#ffb4ab";
  return (
    <div
      className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: `${color}15`, color }}
    >
      <Star className="w-3 h-3" />
      {score}
    </div>
  );
}

export default function ResumePage() {
  return (
    <div className="max-w-[1000px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline text-on-surface">Resume Builder</h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Create, optimize, and manage your professional resumes with AI.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="btn-ghost flex items-center gap-2 text-sm">
            <Upload className="w-4 h-4" /> Import
          </button>
          <button className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" /> New Resume
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-recessed flex items-center gap-3 cursor-pointer hover:bg-surface-low transition-colors">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-on-surface">AI Optimize</p>
            <p className="text-xs text-on-surface-variant">Auto-enhance your resume</p>
          </div>
        </div>
        <div className="card-recessed flex items-center gap-3 cursor-pointer hover:bg-surface-low transition-colors">
          <div className="w-9 h-9 rounded-lg bg-tertiary/10 flex items-center justify-center">
            <FileText className="w-4 h-4 text-tertiary" />
          </div>
          <div>
            <p className="text-sm font-medium text-on-surface">ATS Check</p>
            <p className="text-xs text-on-surface-variant">Scan for compatibility</p>
          </div>
        </div>
        <div className="card-recessed flex items-center gap-3 cursor-pointer hover:bg-surface-low transition-colors">
          <div className="w-9 h-9 rounded-lg bg-success/10 flex items-center justify-center">
            <Download className="w-4 h-4 text-success" />
          </div>
          <div>
            <p className="text-sm font-medium text-on-surface">Export PDF</p>
            <p className="text-xs text-on-surface-variant">Download ready file</p>
          </div>
        </div>
      </div>

      {/* Resume List */}
      <div className="card">
        <h2 className="text-label text-on-surface-variant mb-4">Your Resumes</h2>
        <div className="space-y-1">
          {resumes.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between px-4 py-3.5 rounded-lg hover:bg-surface-high/40 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary/8 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-on-surface">{r.title}</p>
                  <p className="text-xs text-on-surface-variant">
                    Edited {r.lastEdited}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className="text-xs font-medium px-2.5 py-1 rounded-full"
                  style={{
                    background: `${statusColors[r.status]}15`,
                    color: statusColors[r.status],
                  }}
                >
                  {r.status}
                </span>
                <ScoreBadge score={r.score} />
                <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-surface-highest rounded">
                  <MoreVertical className="w-4 h-4 text-outline" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

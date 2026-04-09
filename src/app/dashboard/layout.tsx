"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Shield,
  Lightbulb,
  Mic,
  Globe,
  Settings,
  Sparkles,
  ChevronLeft,
  Search,
} from "lucide-react";
import { useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

const navItems = [
  { icon: LayoutDashboard, label: "Pipeline", href: "/dashboard" },
  { icon: Shield,         label: "Resume Analyser", href: "/dashboard/bias",      color: "#6366f1" },
  { icon: Lightbulb,     label: "Skill Suggester",  href: "/dashboard/skills",    color: "#10b981" },
  { icon: Mic,           label: "Mock Interview",    href: "/dashboard/interview", color: "#f59e0b" },
  { icon: Globe,         label: "Portfolio",         href: "/dashboard/portfolio", color: "#8b5cf6" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ background: "var(--surface-base)" }}
    >
      {/* ── Sidebar ────────────────────────────────────── */}
      <aside
        className={`relative flex flex-col transition-all duration-300 ${
          collapsed ? "w-[68px]" : "w-[260px]"
        }`}
        style={{
          background: "var(--surface-low)",
          borderRight: "1px solid var(--border-card)",
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center gap-2.5 px-4 py-5"
          style={{ borderBottom: "1px solid var(--border-card)" }}
        >
          <Sparkles className="w-6 h-6 shrink-0" style={{ color: "var(--primary, #6366f1)" }} />
          {!collapsed && (
            <span className="text-base font-bold whitespace-nowrap" style={{ color: "var(--on-surface)" }}>
              Career<span style={{ color: "var(--primary, #6366f1)" }}>CDC</span>
            </span>
          )}
        </div>

        {/* Section label */}
        {!collapsed && (
          <div className="px-5 pt-4 pb-1">
            <span
              className="text-[10px] font-bold uppercase tracking-widest"
              style={{ color: "var(--outline)" }}
            >
              Career Pipeline
            </span>
          </div>
        )}

        {/* Nav Items */}
        <nav className="flex-1 py-2 px-2 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all relative ${
                  isActive ? "nav-active" : ""
                }`}
                style={{
                  background: isActive
                    ? "color-mix(in srgb, var(--primary, #6366f1) 8%, var(--surface) 92%)"
                    : "transparent",
                  color: isActive ? "var(--on-surface)" : "var(--on-surface-variant)",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background =
                      "color-mix(in srgb, var(--surface) 60%, transparent)";
                    (e.currentTarget as HTMLElement).style.color = "var(--on-surface)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                    (e.currentTarget as HTMLElement).style.color = "var(--on-surface-variant)";
                  }
                }}
              >
                {/* Color dot */}
                {item.color && !collapsed && (
                  <span
                    className="absolute right-3 w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      background: isActive ? item.color : `${item.color}40`,
                    }}
                  />
                )}
                <item.icon
                  className="w-[18px] h-[18px] shrink-0"
                  style={{ color: isActive ? item.color || "var(--primary)" : undefined }}
                />
                {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom: Settings + Collapse */}
        <div
          className="py-3 px-2 space-y-0.5"
          style={{ borderTop: "1px solid var(--border-card)" }}
        >
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
            style={{ color: "var(--on-surface-variant)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background =
                "color-mix(in srgb, var(--surface) 60%, transparent)";
              (e.currentTarget as HTMLElement).style.color = "var(--on-surface)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--on-surface-variant)";
            }}
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>Settings</span>}
          </Link>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all w-full"
            style={{ color: "var(--on-surface-variant)" }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background =
                "color-mix(in srgb, var(--surface) 60%, transparent)";
              (e.currentTarget as HTMLElement).style.color = "var(--on-surface)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "transparent";
              (e.currentTarget as HTMLElement).style.color = "var(--on-surface-variant)";
            }}
          >
            <ChevronLeft
              className={`w-[18px] h-[18px] shrink-0 transition-transform ${collapsed ? "rotate-180" : ""}`}
            />
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* ── Main Content ──────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header
          className="flex items-center justify-between px-6 py-3"
          style={{
            background: "color-mix(in srgb, var(--surface-low) 80%, transparent)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid var(--border-card)",
          }}
        >
          {/* Search */}
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
              style={{ color: "var(--outline)" }}
            />
            <input
              type="text"
              placeholder="Search modules, actions..."
              className="input-field pl-9 w-72 text-sm"
            />
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-8 h-8",
                },
              }}
            />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 animate-in">
          {children}
        </main>
      </div>
    </div>
  );
}

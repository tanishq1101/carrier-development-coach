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
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

type NavItem = {
  icon: LucideIcon;
  label: string;
  href: string;
  color?: string;
};

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Pipeline", href: "/dashboard" },
  {
    icon: Shield,
    label: "Resume Analyser",
    href: "/dashboard/bias",
    color: "#6366f1",
  },
  {
    icon: Lightbulb,
    label: "Skill Suggester",
    href: "/dashboard/skills",
    color: "#10b981",
  },
  {
    icon: Mic,
    label: "Mock Interview",
    href: "/dashboard/interview",
    color: "#f59e0b",
  },
  {
    icon: Globe,
    label: "Portfolio",
    href: "/dashboard/portfolio",
    color: "#8b5cf6",
  },
];

function SidebarContent({
  collapsed,
  pathname,
  showCollapseControl,
  onNavigate,
  onToggleCollapse,
}: {
  collapsed: boolean;
  pathname: string;
  showCollapseControl: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
}) {
  const isSettingsActive = pathname.startsWith("/dashboard/settings");

  return (
    <>
      <div
        className="flex items-center gap-2.5 px-4 py-5"
        style={{ borderBottom: "1px solid var(--border-card)" }}
      >
        <Sparkles
          className="w-6 h-6 shrink-0"
          style={{ color: "var(--primary, #6366f1)" }}
        />
        {!collapsed && (
          <span
            className="text-base font-bold whitespace-nowrap"
            style={{ color: "var(--on-surface)" }}
          >
            Career<span style={{ color: "var(--primary, #6366f1)" }}>CDC</span>
          </span>
        )}
      </div>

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
              onClick={onNavigate}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all relative ${
                isActive
                  ? "nav-active text-on-surface"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface/60"
              }`}
              style={
                isActive
                  ? {
                      background:
                        "color-mix(in srgb, var(--primary, #6366f1) 8%, var(--surface) 92%)",
                    }
                  : undefined
              }
            >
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
                style={{
                  color: isActive ? item.color || "var(--primary)" : undefined,
                }}
              />
              {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div
        className="py-3 px-2 space-y-0.5"
        style={{ borderTop: "1px solid var(--border-card)" }}
      >
        <Link
          href="/dashboard/settings"
          onClick={onNavigate}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
            isSettingsActive
              ? "text-on-surface bg-surface/60"
              : "text-on-surface-variant hover:text-on-surface hover:bg-surface/60"
          }`}
        >
          <Settings className="w-[18px] h-[18px] shrink-0" />
          {!collapsed && <span>Settings</span>}
        </Link>

        {showCollapseControl && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all w-full text-on-surface-variant hover:text-on-surface hover:bg-surface/60"
          >
            <ChevronLeft
              className={`w-[18px] h-[18px] shrink-0 transition-transform ${
                collapsed ? "rotate-180" : ""
              }`}
            />
            {!collapsed && <span>Collapse</span>}
          </button>
        )}
      </div>
    </>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [mobileMenuOpen]);

  const currentPageLabel = useMemo(() => {
    if (pathname.startsWith("/dashboard/settings")) return "Settings";
    const current = navItems.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href)
    );
    return current?.label ?? "Dashboard";
  }, [pathname]);

  return (
    <div
      className="flex min-h-screen h-dvh overflow-hidden"
      style={{ background: "var(--surface-base)" }}
    >
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Close sidebar menu"
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[280px] flex flex-col transition-transform duration-300 lg:hidden ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{
          background: "var(--surface-low)",
          borderRight: "1px solid var(--border-card)",
        }}
      >
        <div className="absolute top-3 right-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="w-8 h-8 rounded-lg border flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface/60"
            style={{ borderColor: "var(--border-card)" }}
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <SidebarContent
          collapsed={false}
          pathname={pathname}
          showCollapseControl={false}
          onNavigate={() => setMobileMenuOpen(false)}
        />
      </aside>

      <aside
        className={`relative hidden lg:flex lg:flex-col transition-all duration-300 ${
          collapsed ? "w-[72px]" : "w-[260px]"
        }`}
        style={{
          background: "var(--surface-low)",
          borderRight: "1px solid var(--border-card)",
        }}
      >
        <SidebarContent
          collapsed={collapsed}
          pathname={pathname}
          showCollapseControl
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header
          className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3"
          style={{
            background: "color-mix(in srgb, var(--surface-low) 80%, transparent)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid var(--border-card)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-lg border flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface/60 shrink-0"
              style={{ borderColor: "var(--border-card)" }}
              aria-label="Open sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <p className="text-sm sm:text-base font-semibold text-on-surface truncate">
              {currentPageLabel}
            </p>

            <div className="relative hidden md:block">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                style={{ color: "var(--outline)" }}
              />
              <input
                type="text"
                placeholder="Search modules, actions..."
                className="input-field pl-9 w-64 lg:w-72 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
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

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 animate-in">{children}</main>
      </div>
    </div>
  );
}

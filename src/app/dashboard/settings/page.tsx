"use client";

import { Bell, Palette, Globe, Shield } from "lucide-react";
import { UserProfile } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { useTheme } from "@/components/ThemeProvider";

export default function SettingsPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="max-w-[900px] mx-auto space-y-6">
      <div>
        <h1 className="text-headline text-on-surface">Settings</h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Manage your account, preferences, and integrations.
        </p>
      </div>

      {/* Clerk Profile — theme-aware */}
      <div className="card overflow-hidden">
        <UserProfile
          routing="hash"
          appearance={{
            baseTheme: isDark ? dark : undefined,
            elements: {
              rootBox: "w-full",
              card: "bg-transparent shadow-none border-none w-full",
              navbar: isDark
                ? "bg-transparent border-r border-[rgba(70,69,84,0.15)]"
                : "bg-transparent border-r border-[rgba(0,0,0,0.08)]",
              navbarButton: isDark
                ? "text-[var(--on-surface-variant)] hover:bg-[rgba(34,42,61,0.5)]"
                : "text-[var(--on-surface-variant)] hover:bg-[rgba(0,0,0,0.04)]",
              navbarButton__active: isDark
                ? "text-[var(--on-surface)] bg-[rgba(34,42,61,0.8)]"
                : "text-[var(--on-surface)] bg-[rgba(0,0,0,0.06)]",
              pageScrollBox: "p-0 bg-transparent",
              page: "bg-transparent",
              profilePage: "bg-transparent",
              profileSection__profile: isDark
                ? "border-b border-[rgba(70,69,84,0.15)]"
                : "border-b border-[rgba(0,0,0,0.08)]",
              profileSection__emailAddresses: isDark
                ? "border-b border-[rgba(70,69,84,0.15)]"
                : "border-b border-[rgba(0,0,0,0.08)]",
              profileSection__connectedAccounts: isDark
                ? "border-b border-[rgba(70,69,84,0.15)]"
                : "border-b border-[rgba(0,0,0,0.08)]",
              headerTitle: "text-[var(--on-surface)]",
              headerSubtitle: "text-[var(--on-surface-variant)]",
              profileSectionTitleText: "text-[var(--on-surface)]",
              formFieldLabel: "text-[var(--on-surface-variant)]",
              formFieldInput: isDark
                ? "bg-[#060e20] text-[var(--on-surface)] border-[rgba(70,69,84,0.25)]"
                : "bg-[var(--surface-lowest)] text-[var(--on-surface)] border-[rgba(0,0,0,0.12)]",
              badge: "bg-[rgba(16,185,129,0.15)] text-[var(--success)] border border-[rgba(16,185,129,0.3)]",
              avatarBox: "border-2 border-[rgba(99,102,241,0.25)]",
            },
            variables: isDark
              ? {
                  colorPrimary: "#c0c1ff",
                  colorTextOnPrimaryBackground: "#0b1326",
                  colorBackground: "transparent",
                  colorInputBackground: "#060e20",
                  colorInputText: "#dae2fd",
                  colorText: "#dae2fd",
                  colorTextSecondary: "#c7c4d7",
                  colorNeutral: "#c7c4d7",
                  colorDanger: "#ffb4ab",
                  borderRadius: "0.5rem",
                }
              : {
                  colorPrimary: "#4f46e5",
                  colorTextOnPrimaryBackground: "#ffffff",
                  colorBackground: "transparent",
                  colorInputBackground: "#f1f3f9",
                  colorInputText: "#111827",
                  colorText: "#111827",
                  colorTextSecondary: "#6b7280",
                  colorNeutral: "#6b7280",
                  colorDanger: "#dc2626",
                  borderRadius: "0.5rem",
                },
          }}
        />
      </div>

      {/* Platform Settings */}
      <div className="card">
        <h2 className="text-label text-on-surface-variant mb-4">Platform</h2>
        <div className="space-y-1">
          {[
            { icon: Bell, label: "Notifications", value: "Email + In-app" },
            {
              icon: Palette,
              label: "Theme",
              value: isDark ? "Dark (Obsidian)" : "Light (Clarity)",
            },
            { icon: Globe, label: "Language", value: "English" },
            { icon: Shield, label: "Privacy", value: "Standard" },
          ].map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between px-4 py-3.5 rounded-lg hover:bg-surface-high/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <item.icon className="w-4 h-4 text-on-surface-variant" />
                <span className="text-sm text-on-surface">{item.label}</span>
              </div>
              <span className="text-sm text-on-surface-variant">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

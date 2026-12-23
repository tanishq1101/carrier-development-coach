import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { signInReady } from "@/server/auth/ready";

const edge = { border: "1px solid color-mix(in srgb, var(--soft) 55%, transparent) !important", borderRadius: "7px" };

/** Clerk's screens in this site's colours. The variables change with the theme, so dark mode follows by itself. */
const appearance = {
  variables: {
    colorPrimary: "var(--dado)",
    colorPrimaryForeground: "var(--on-dado)",
    colorBackground: "var(--surface)",
    colorForeground: "var(--ink)",
    colorMuted: "var(--sunk)",
    colorMutedForeground: "var(--soft)",
    colorNeutral: "var(--ink)",
    colorInput: "var(--surface)",
    colorInputForeground: "var(--ink)",
    colorBorder: "var(--line)",
    colorRing: "var(--brass)",
    colorDanger: "var(--bad)",
    colorSuccess: "var(--good)",
    colorWarning: "var(--warn)",
    fontFamily: "inherit",
    borderRadius: "7px",
  },
  options: { termsPageUrl: "/terms", privacyPageUrl: "/privacy", socialButtonsVariant: "blockButton" as const },
  elements: {
    // Clerk draws these edges too faintly for this palette, and its own rules win without !important.
    formFieldInput: edge,
    phoneInputBox: { ...edge, "& input": { border: "none !important" } },
    socialButtonsBlockButton: edge,
    otpCodeFieldInput: edge,
    badge: { color: "var(--soft)", backgroundColor: "var(--sunk)", border: "1px solid var(--line)" },
    footerActionLink: { color: "var(--link)" },
    formFieldAction: { color: "var(--link)" },
    identityPreviewEditButton: { color: "var(--link)" },
    formResendCodeLink: { color: "var(--link)" },
    // Deleting is done in Settings, which removes the data here as well as the sign-in.
    profileSection__danger: { display: "none" },
  },
};

/** Wraps only the pages that need an account, so the home page doesn't load Clerk. */
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!signInReady) return children;
  return (
    <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up" signInFallbackRedirectUrl="/dashboard" signUpFallbackRedirectUrl="/dashboard" afterSignOutUrl="/" appearance={appearance}>
      {children}
    </ClerkProvider>
  );
}

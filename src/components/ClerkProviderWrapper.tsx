"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { useTheme } from "./ThemeProvider";

export function ClerkProviderWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useTheme();

  const isDark = theme === "dark";

  return (
    <ClerkProvider
      appearance={{
        baseTheme: isDark ? dark : undefined,
        variables: isDark
          ? {
              colorPrimary: "#6366f1",
              colorBackground: "#171f33",
              colorInputBackground: "#060e20",
              colorText: "#dae2fd",
              fontFamily: "Inter, system-ui, sans-serif",
              borderRadius: "0.5rem",
            }
          : {
              colorPrimary: "#4f46e5",
              colorBackground: "#ffffff",
              colorInputBackground: "#f1f3f9",
              colorText: "#111827",
              fontFamily: "Inter, system-ui, sans-serif",
              borderRadius: "0.5rem",
            },
      }}
    >
      {children}
    </ClerkProvider>
  );
}

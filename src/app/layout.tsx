import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ClerkProviderWrapper } from "@/components/ClerkProviderWrapper";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerCDC — AI-Powered Career Development Coach",
  description:
    "Analyze your resume, bridge skill gaps, practice mock interviews, and build your portfolio — all in one guided AI pipeline.",
  keywords: [
    "AI",
    "career development",
    "resume analyzer",
    "skill suggester",
    "mock interview",
    "portfolio",
    "career coach",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Anti-FOUC: Set theme before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('cdc-theme');var p=window.matchMedia('(prefers-color-scheme:light)').matches?'light':'dark';document.documentElement.setAttribute('data-theme',t||p);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased min-h-screen bg-surface-base text-on-surface">
        <ThemeProvider>
          <ClerkProviderWrapper>
            {children}
          </ClerkProviderWrapper>
        </ThemeProvider>
      </body>
    </html>
  );
}

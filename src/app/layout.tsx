import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { ReactNode } from "react";
import { themeScript } from "@/components/theme";
import { ToastProvider } from "@/components/ui/toast";
import { brand } from "@/lib/brand";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: { default: `${brand.name}, ${brand.descriptor.toLowerCase()}`, template: `%s | ${brand.name}` },
  description: brand.description,
  openGraph: { title: brand.name, description: brand.description, type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eff3f0" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1f19" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable} data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        {/* First in the body, not in <head>: Next.js adds its own scripts to <head> while the page is still
            arriving, and React could then mistake one of them for this one and redraw the whole page. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <a href="#main" className="sr-only z-50 rounded-md bg-ink px-4 py-2 text-wall focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to content
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

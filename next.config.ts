import type { NextConfig } from "next";
import { clerkHost } from "./src/lib/clerk";

const dev = process.env.NODE_ENV === "development";

const clerk = clerkHost();
const clerkOrigin = clerk ? ` https://${clerk}` : "";

const csp = [
  "default-src 'self'",
  // Next.js writes inline scripts into static pages. React's dev tools also need eval.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${clerkOrigin} https://challenges.cloudflare.com https://*.protect.clerk.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://img.clerk.com",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}${clerkOrigin} https://*.protect.clerk.com:* https://clerk-telemetry.com`,
  "worker-src 'self' blob:",
  // Clerk's bot check runs in a frame from Cloudflare.
  "frame-src 'self' https://challenges.cloudflare.com https://*.protect.clerk.com",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: { position: "bottom-right" },
  // Loads WebAssembly from its own folder, which bundling would break.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Only used by the embedded database, but traced so a self-hosted build has them.
  outputFileTracingIncludes: { "/*": ["./drizzle/**/*"] },
  async redirects() {
    // Addresses from before Clerk, which handles both inside /sign-in.
    return ["/forgot-password", "/reset-password"].map((source) => ({ source, destination: "/sign-in", permanent: false }));
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(self), fullscreen=(self), geolocation=(), payment=(), usb=()" },
          ...(process.env.APP_URL?.startsWith("https://") ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
        ],
      },
    ];
  },
};

export default nextConfig;

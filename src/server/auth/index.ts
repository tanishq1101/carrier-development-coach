import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { brand } from "@/lib/brand";
import { getDb, schema } from "../db";
import { env } from "../env";
import { take } from "../services/rate-limit";
import { emailEnabled, sendEmail } from "../services/email";

function secret() {
  if (env.AUTH_SECRET) return env.AUTH_SECRET;
  if (env.isProduction && !env.isBuild && !env.ALLOW_EMBEDDED_DB) {
    throw new Error("AUTH_SECRET is not set. Generate one with: openssl rand -base64 32");
  }
  return "development-only-secret-do-not-deploy-0000";
}

/** Which addresses sign-in accepts. APP_URL when set, else the ones Vercel gives this deployment, else this machine. */
function baseURL() {
  if (env.APP_URL) return env.APP_URL;
  const vercel = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_URL].filter((h): h is string => Boolean(h));
  if (vercel.length) return { allowedHosts: vercel, protocol: "https" as const };
  if (!env.isProduction) return { allowedHosts: ["localhost:*", "127.0.0.1:*", "192.168.*:*", "10.*:*"], protocol: "http" as const, fallback: "http://localhost:3000" };
  return undefined; // taken from the request; set APP_URL to pin it
}

async function build() {
  const db = await getDb();
  return betterAuth({
    appName: brand.name,
    baseURL: baseURL(),
    secret: secret(),
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      // Without an email provider there is no safe way to prove ownership, so no reset is offered.
      ...(emailEnabled() && {
        sendResetPassword: async ({ user, url }) => {
          await sendEmail({
            to: user.email,
            subject: `Reset your ${brand.name} password`,
            text: `Hi ${user.name},\n\nUse this link to choose a new password. It expires in an hour.\n\n${url}\n\nIf you didn't ask for this, ignore this email.`,
          });
        },
        revokeSessionsOnPasswordReset: true,
      }),
    },
    socialProviders: {
      ...(env.GOOGLE_CLIENT_ID &&
        env.GOOGLE_CLIENT_SECRET && {
          google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
        }),
      ...(env.GITHUB_CLIENT_ID &&
        env.GITHUB_CLIENT_SECRET && {
          github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET },
        }),
    },
    session: {
      expiresIn: 60 * 60 * 24 * 14,
      updateAge: 60 * 60 * 24,
    },
    user: { deleteUser: { enabled: true } },
    // Kept in the database, so the count holds when several servers share the traffic. The numbers are per
    // address and leave room for a classroom behind one connection.
    rateLimit: {
      enabled: env.isProduction,
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 300, max: 30 },
        "/sign-up/email": { window: 3600, max: 60 },
        "/request-password-reset": { window: 3600, max: 10 },
        "/reset-password": { window: 3600, max: 20 },
      },
      customStorage: {
        consume: async (key, rule) => {
          const { allowed, retryAfter } = await take(`auth:${key}`, rule.max, rule.window);
          return { allowed, retryAfter: allowed ? null : retryAfter };
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export type Auth = Awaited<ReturnType<typeof build>>;
const holder = globalThis as unknown as { __auth?: Promise<Auth> };

export function getAuth(): Promise<Auth> {
  holder.__auth ??= build().catch((err) => {
    holder.__auth = undefined;
    throw err;
  });
  return holder.__auth;
}

export const socialProviders = {
  google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
  github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
};

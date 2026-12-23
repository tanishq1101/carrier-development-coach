import "server-only";
import { randomBytes } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { brand } from "@/lib/brand";
import { getDb, schema, type Db } from "../db";
import { env } from "../env";
import { take } from "../services/rate-limit";
import { emailEnabled, sendEmail } from "../services/email";

/**
 * Signs sessions. AUTH_SECRET wins when it's set. Otherwise one is made on first use and kept in the
 * database, next to the sessions it protects, so a new deployment has one thing fewer to set up.
 */
export async function sessionSecret(db: Db) {
  if (env.AUTH_SECRET) return env.AUTH_SECRET;
  const t = schema.serverSecret;
  // Two servers can start at once. The first write wins and both read it back.
  await db.insert(t).values({ name: "auth", value: randomBytes(32).toString("base64") }).onConflictDoNothing();
  const [row] = await db.select().from(t).where(eq(t.name, "auth"));
  return row.value;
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
    secret: await sessionSecret(db),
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
    // The home page is cached and may be showing this person's review.
    user: { deleteUser: { enabled: true, afterDelete: async () => revalidatePath("/") } },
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

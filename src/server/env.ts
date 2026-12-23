import path from "node:path";
import { z } from "zod";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optional = z.preprocess(blank, z.string().trim().optional());

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  APP_URL: z.preprocess(blank, z.url().optional()),
  DATABASE_URL: optional,
  DATABASE_POOL_MAX: z.preprocess(blank, z.coerce.number().int().positive().default(5)),
  ALLOW_EMBEDDED_DB: z.preprocess((v) => v === "1" || v === "true", z.boolean()),
  EMBEDDED_DB_DIR: z.preprocess(blank, z.string().default(path.join(process.cwd(), ".data", "pg"))),

  AUTH_SECRET: optional,
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  GITHUB_CLIENT_ID: optional,
  GITHUB_CLIENT_SECRET: optional,

  AI_PROVIDER: z.preprocess(blank, z.enum(["gemini", "groq", "anthropic", "openai", "custom"]).optional()),
  AI_MODEL: optional,
  AI_BASE_URL: optional,
  AI_API_KEY: optional,
  GEMINI_API_KEY: optional,
  GROQ_API_KEY: optional,
  ANTHROPIC_API_KEY: optional,
  OPENAI_API_KEY: optional,

  ADZUNA_APP_ID: optional,
  ADZUNA_APP_KEY: optional,

  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,
});

/** Other names the same setting goes by: Vercel's database integrations and Google's own docs differ. */
const first = (...names: string[]) => names.map((n) => process.env[n]).find((v) => v?.trim());
const parsed = schema.parse({
  ...process.env,
  DATABASE_URL: first("DATABASE_URL", "POSTGRES_URL"),
  GEMINI_API_KEY: first("GEMINI_API_KEY", "GOOGLE_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY"),
});

export const env = {
  ...parsed,
  isProduction: parsed.NODE_ENV === "production",
  /** `next build` loads modules without serving traffic, so secrets may be absent then. */
  isBuild: process.env.NEXT_PHASE === "phase-production-build",
};

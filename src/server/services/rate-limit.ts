import { lt, sql } from "drizzle-orm";
import { getDb, schema } from "../db";
import { AppError } from "./errors";

const LIMITS = {
  resume: [20, 3600],
  ai: [60, 3600],
  coach: [40, 3600],
  jobs: [60, 3600],
  interview: [15, 3600],
  review: [10, 3600],
} as const;

/** Counts one use of a key. One statement, so parallel requests can't slip past, and it holds across servers. */
export async function take(key: string, max: number, seconds: number) {
  const db = await getDb();
  const t = schema.rateLimit;
  const resetAt = new Date(Date.now() + seconds * 1000);
  const [row] = await db
    .insert(t)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: t.key,
      set: {
        count: sql`case when ${t.resetAt} < now() then 1 else ${t.count} + 1 end`,
        resetAt: sql`case when ${t.resetAt} < now() then excluded.reset_at else ${t.resetAt} end`,
      },
    })
    .returning();
  // Spent counters are cleared now and then, so the table stays small.
  if (Math.random() < 0.01) await db.delete(t).where(lt(t.resetAt, sql`now()`));
  return { allowed: row.count <= max, retryAfter: Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 1000)) };
}

/** Throws when a person's hourly allowance is spent. */
export async function limit(kind: keyof typeof LIMITS, userId: string) {
  const [max, seconds] = LIMITS[kind];
  const { allowed, retryAfter } = await take(`${kind}:${userId}`, max, seconds);
  if (allowed) return;
  const minutes = Math.ceil(retryAfter / 60);
  throw new AppError(`That's the hourly limit. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`, 429);
}

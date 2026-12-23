import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../db";
import { AppError } from "./errors";

const t = schema.review;

export const reviewInput = z.object({
  name: z.string().trim().min(1, "Add the name to show.").max(60),
  detail: z.string().trim().max(80).default(""),
  text: z.string().trim().min(40, "Write at least a sentence, so it's useful to someone else.").max(500),
});

/** Saves or replaces a person's review. Every change needs approving again, so nothing unread is ever public. */
export async function saveReview(userId: string, input: z.infer<typeof reviewInput>) {
  const db = await getDb();
  const used = await db.query.resume.findFirst({ columns: { id: true }, where: eq(schema.resume.userId, userId) });
  if (!used) throw new AppError("Score a resume first, so the review comes from someone who has used it.");
  const values = { ...input, approved: false };
  await db.insert(t).values({ userId, ...values }).onConflictDoUpdate({ target: t.userId, set: { ...values, updatedAt: new Date() } });
}

export async function withdrawReview(userId: string) {
  const db = await getDb();
  await db.delete(t).where(eq(t.userId, userId));
}

export async function myReview(userId: string) {
  const db = await getDb();
  return (await db.query.review.findFirst({ where: eq(t.userId, userId) })) ?? null;
}

/** Approved ones, newest first. Holds only what the person agreed to show. */
export async function publicReviews(limit = 6) {
  const db = await getDb();
  return db.select({ name: t.name, detail: t.detail, text: t.text }).from(t).where(eq(t.approved, true)).orderBy(desc(t.updatedAt)).limit(limit);
}

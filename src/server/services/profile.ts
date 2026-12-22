import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../db";
import { findRole } from "../engines/taxonomy";

export type Profile = typeof schema.profile.$inferSelect;

export const profileInput = z.object({
  targetRole: z
    .string()
    .trim()
    .max(80)
    .transform((v) => (v ? (findRole(v)?.name ?? v) : null)),
  level: z.enum(["entry", "mid", "senior", "lead"]),
  country: z
    .string()
    .trim()
    .max(60)
    .transform((v) => v || null),
  remoteOnly: z.boolean(),
  hoursPerWeek: z.coerce.number().int().min(1).max(60),
});

export async function getProfile(userId: string): Promise<Profile> {
  const db = await getDb();
  const found = await db.query.profile.findFirst({ where: eq(schema.profile.userId, userId) });
  if (found) return found;
  await db.insert(schema.profile).values({ userId }).onConflictDoNothing();
  return (await db.query.profile.findFirst({ where: eq(schema.profile.userId, userId) }))!;
}

export async function updateProfile(userId: string, input: Partial<z.infer<typeof profileInput>>) {
  await getProfile(userId);
  const db = await getDb();
  const [row] = await db.update(schema.profile).set(input).where(eq(schema.profile.userId, userId)).returning();
  return row;
}

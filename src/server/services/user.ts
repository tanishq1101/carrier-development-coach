import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "../db";

export type Identity = {
  clerkId: string;
  name: string | null;
  /** Only ever an address Clerk has verified. An existing account is handed over on the strength of it. */
  email: string | null;
  phone: string | null;
  image: string | null;
};

const t = schema.user;
const REFRESH_MS = 10 * 60_000;

const details = (who: Identity) => ({
  name: who.name?.trim() || who.email?.split("@")[0] || "New member",
  email: who.email,
  phone: who.phone,
  image: who.image,
  emailVerified: Boolean(who.email),
  syncedAt: new Date(),
});

export async function findByClerkId(clerkId: string) {
  const db = await getDb();
  return (await db.query.user.findFirst({ where: eq(t.clerkId, clerkId) })) ?? null;
}

/** Names and addresses are changed in Clerk, so the copy here is read again now and then. */
export const isStale = (user: { syncedAt: Date | null }) => !user.syncedAt || Date.now() - user.syncedAt.getTime() > REFRESH_MS;

export async function refresh(id: string, who: Identity) {
  const db = await getDb();
  const [row] = await db.update(t).set(details(who)).where(eq(t.id, id)).returning();
  return row ?? null;
}

/**
 * First visit after signing in. An account from before Clerk is picked up when its address matches and
 * nobody has claimed it. One that is already claimed is never handed over, whatever the address says.
 */
export async function connect(who: Identity) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    // Two pages can load at once on that first visit. The second waits here and finds the row.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${who.clerkId}))`);
    const mine = await tx.query.user.findFirst({ where: eq(t.clerkId, who.clerkId) });
    if (mine) return mine;
    if (who.email) {
      const [earlier] = await tx
        .update(t)
        .set({ ...details(who), clerkId: who.clerkId })
        .where(and(isNull(t.clerkId), eq(sql`lower(${t.email})`, who.email.toLowerCase())))
        .returning();
      if (earlier) return earlier;
    }
    const [created] = await tx
      .insert(t)
      .values({ id: crypto.randomUUID(), clerkId: who.clerkId, ...details(who) })
      .returning();
    return created;
  });
}

/** Everything they own goes with the row. */
export async function remove(id: string) {
  const db = await getDb();
  await db.delete(t).where(eq(t.id, id));
}

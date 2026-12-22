import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "../db";

export async function record(userId: string, type: string, summary: string, href?: string) {
  const db = await getDb();
  await db.insert(schema.activity).values({ userId, type, summary, href });
}

export async function recentActivity(userId: string, limit = 8) {
  const db = await getDb();
  return db.query.activity.findMany({
    where: eq(schema.activity.userId, userId),
    orderBy: desc(schema.activity.createdAt),
    limit,
  });
}

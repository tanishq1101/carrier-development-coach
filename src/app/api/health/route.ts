import { sql } from "drizzle-orm";
import { aiEnabled } from "@/server/ai";
import { databaseReady, getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!databaseReady) return Response.json({ ok: false, reason: "No database is connected. Set DATABASE_URL and redeploy." }, { status: 503 });
  try {
    await (await getDb()).execute(sql`select 1`);
    return Response.json({ ok: true, ai: aiEnabled() });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}

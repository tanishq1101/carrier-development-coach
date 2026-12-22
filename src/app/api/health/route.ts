import { sql } from "drizzle-orm";
import { aiEnabled } from "@/server/ai";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await (await getDb()).execute(sql`select 1`);
    return Response.json({ ok: true, ai: aiEnabled() });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}

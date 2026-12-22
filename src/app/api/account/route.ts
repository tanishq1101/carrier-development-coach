import { respond } from "@/server/respond";
import { exportAccount } from "@/server/services/account";

export async function GET() {
  return respond(
    async (user) =>
      new Response(JSON.stringify(await exportAccount(user.id), null, 2), {
        headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="career-data.json"', "cache-control": "no-store" },
      }),
  );
}

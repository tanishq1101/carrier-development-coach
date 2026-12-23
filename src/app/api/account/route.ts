import { auth, clerkClient, reverificationErrorResponse } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { respond } from "@/server/respond";
import { exportAccount } from "@/server/services/account";
import { remove } from "@/server/services/user";

export async function GET() {
  return respond(
    async (user) =>
      new Response(JSON.stringify(await exportAccount(user.id), null, 2), {
        headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="career-data.json"', "cache-control": "no-store" },
      }),
  );
}

export async function DELETE() {
  return respond(async (user) => {
    const { has, userId } = await auth();
    if (!has({ reverification: "strict" })) return reverificationErrorResponse("strict");
    // The data first. If Clerk then fails, they can still sign in and try again.
    await remove(user.id);
    revalidatePath("/"); // the home page is cached and may be showing their review
    await (await clerkClient()).users.deleteUser(userId!);
    return null;
  });
}

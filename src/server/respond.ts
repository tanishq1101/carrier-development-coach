import "server-only";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { currentUser } from "./auth/session";
import { AppError } from "./services/errors";

type User = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

function explain(err: unknown): { message: string; status: number } {
  if (err instanceof AppError) return { message: err.message, status: err.status };
  if (err instanceof ZodError) return { message: err.issues[0]?.message ?? "Check what you entered.", status: 400 };
  console.error(err);
  return { message: "Something broke on our side. Try again in a moment.", status: 500 };
}

/** Wraps a server action: checks who's asking, then turns any error into a message. */
export async function action<T>(run: (user: User) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You've been signed out. Sign in again to continue." };
    const data = await run(user);
    // One change can move the cycle forward, which every tab shows, so the whole portal refreshes.
    revalidatePath("/dashboard", "layout");
    return { ok: true, data };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: explain(err).message };
  }
}

/** The same for route handlers. */
export async function respond(run: (user: User) => Promise<Response | object | null>): Promise<Response> {
  try {
    const user = await currentUser();
    if (!user) return Response.json({ error: "Sign in to continue." }, { status: 401 });
    const out = await run(user);
    return out instanceof Response ? out : Response.json(out ?? { ok: true });
  } catch (err) {
    unstable_rethrow(err);
    const { message, status } = explain(err);
    return Response.json({ error: message }, { status });
  }
}

import { z } from "zod";
import { STARTERS, type TabId } from "@/lib/coach-starters";
import { aiEnabled } from "@/server/ai";
import { respond } from "@/server/respond";
import { clearCoach, coachHistory, coachReply } from "@/server/services/coach";

export const maxDuration = 60;

const input = z.object({
  question: z.string().trim().min(1, "Type a question first.").max(2000, "Keep it under 2,000 characters."),
  tab: z.enum(Object.keys(STARTERS) as [TabId, ...TabId[]]),
});

export async function GET() {
  return respond(async (user) => ({
    ai: aiEnabled(),
    messages: (await coachHistory(user.id)).map(({ id, role, content }) => ({ id, role, content })),
  }));
}

export async function POST(request: Request) {
  return respond(async (user) => {
    const { question, tab } = input.parse(await request.json().catch(() => ({})));
    const reply = coachReply(user, question, tab);
    // Waits for the first piece, so a refusal such as the hourly limit is still a proper error response.
    const first = await reply.next();
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        if (!first.done) controller.enqueue(encoder.encode(first.value));
        // Reads to the end even if the tab closes, so the whole reply is saved.
        let open = true;
        for await (const piece of reply) {
          if (!open) continue;
          try {
            controller.enqueue(encoder.encode(piece));
          } catch {
            open = false;
          }
        }
        if (open) controller.close();
      },
    });
    return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
  });
}

export async function DELETE() {
  return respond(async (user) => {
    await clearCoach(user.id);
    return { ok: true };
  });
}

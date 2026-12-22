import { z } from "zod";
import { respond } from "@/server/respond";
import { finishInterview, logIntegrity, nextQuestion, openInterview, submitAnswer } from "@/server/services/interview";

export const maxDuration = 60;

const seat = z.string().max(64);
const input = z.discriminatedUnion("op", [
  z.object({ op: z.literal("open"), seat: seat.nullable() }),
  z.object({ op: z.literal("next"), seat }),
  z.object({ op: z.literal("answer"), seat, questionId: z.string().max(64), text: z.string().max(20_000) }),
  z.object({ op: z.literal("event"), seat, type: z.string().max(40) }),
  z.object({ op: z.literal("finish"), seat }),
]);

export async function POST(request: Request, { params }: RouteContext<"/api/interview/[id]">) {
  return respond(async (user) => {
    const { id } = await params;
    const body = input.parse(await request.json().catch(() => ({})));
    switch (body.op) {
      case "open":
        return openInterview(user.id, id, body.seat);
      case "next":
        return { question: await nextQuestion(user.id, id, body.seat) };
      case "answer":
        return submitAnswer(user.id, id, body.seat, body.questionId, body.text);
      case "event":
        await logIntegrity(user.id, id, body.seat, body.type);
        return { ok: true };
      case "finish":
        await finishInterview(user.id, id, body.seat);
        return { ok: true };
    }
  });
}

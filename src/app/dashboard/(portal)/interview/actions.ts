"use server";

import { action } from "@/server/respond";
import { createInterview, interviewInput, removeInterview } from "@/server/services/interview";

export async function startInterview(data: FormData) {
  return action((user) =>
    createInterview(
      user.id,
      interviewInput.parse({ role: data.get("role") ?? "", kind: data.get("kind"), count: data.get("count"), secure: data.get("mode") === "secure", jobId: data.get("jobId") || null }),
    ),
  );
}

export async function deleteInterview(id: string) {
  return action((user) => removeInterview(user.id, String(id)));
}

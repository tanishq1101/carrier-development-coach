"use server";

import { action } from "@/server/respond";
import { deleteResume, reviewWithAi } from "@/server/services/resume";

export async function aiReview(id: string) {
  return action(async (user) => {
    await reviewWithAi(user.id, String(id));
  });
}

export async function removeResume(id: string) {
  return action((user) => deleteResume(user.id, String(id)));
}

"use server";

import { revalidatePath } from "next/cache";
import { testProvider } from "@/server/ai";
import { action } from "@/server/respond";
import { limit } from "@/server/services/rate-limit";
import { reviewInput, saveReview, withdrawReview } from "@/server/services/review";

export async function testAi() {
  return action(async (user) => {
    await limit("ai", user.id);
    return testProvider();
  });
}

export async function sendReview(form: FormData) {
  return action(async (user) => {
    await limit("review", user.id);
    await saveReview(user.id, reviewInput.parse(Object.fromEntries(form)));
    revalidatePath("/"); // an approved one comes down until the new words are checked
  });
}

export async function removeReview() {
  return action(async (user) => {
    await withdrawReview(user.id);
    revalidatePath("/");
  });
}

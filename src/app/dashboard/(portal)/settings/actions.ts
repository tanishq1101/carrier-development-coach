"use server";

import { testProvider } from "@/server/ai";
import { action } from "@/server/respond";
import { limit } from "@/server/services/rate-limit";

export async function testAi() {
  return action(async (user) => {
    await limit("ai", user.id);
    return testProvider();
  });
}

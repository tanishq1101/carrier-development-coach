"use server";

import { action } from "@/server/respond";
import { completeCycle } from "@/server/services/cycle";
import { profileInput, updateProfile } from "@/server/services/profile";

export async function saveProfile(data: FormData) {
  return action(async (user) => {
    const input = profileInput.parse({
      targetRole: data.get("targetRole") ?? "",
      level: data.get("level"),
      country: data.get("country") ?? "",
      remoteOnly: data.get("remoteOnly") === "on",
      hoursPerWeek: data.get("hoursPerWeek"),
    });
    await updateProfile(user.id, input);
  });
}

export async function closeCycle() {
  return action((user) => completeCycle(user.id));
}

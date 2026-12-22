"use server";

import { action } from "@/server/respond";
import { AppError } from "@/server/services/errors";
import { runSkillCheck, setSkill } from "@/server/services/skills";

export async function checkSkills(role: string) {
  return action(async (user) => {
    const wanted = String(role).trim().slice(0, 80);
    if (!wanted) throw new AppError("Choose a role first.");
    await runSkillCheck(user.id, wanted);
  });
}

/** Confirms or withdraws a skill, then rescores so the page never shows an old number. */
export async function confirmSkill(skill: string, on: boolean, role: string) {
  return action(async (user) => {
    await setSkill(user.id, String(skill), Boolean(on));
    await runSkillCheck(user.id, String(role).slice(0, 80));
  });
}

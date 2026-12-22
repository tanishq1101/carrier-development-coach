"use server";

import { z } from "zod";
import { action } from "@/server/respond";
import { addTask, removeTask, setTaskStatus, taskInput } from "@/server/services/plan";

export async function createTask(data: FormData) {
  return action((user) => addTask(user.id, taskInput.parse({ title: data.get("title") ?? "", detail: data.get("detail") ?? "", hours: data.get("hours") || 1 })));
}

export async function moveTask(id: string, status: string) {
  return action((user) => setTaskStatus(user.id, String(id), z.enum(["todo", "doing", "done"]).parse(status)));
}

export async function deleteTask(id: string) {
  return action((user) => removeTask(user.id, String(id)));
}

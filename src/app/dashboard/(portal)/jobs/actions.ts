"use server";

import { z } from "zod";
import { action } from "@/server/respond";
import * as jobs from "@/server/services/jobs";

export async function saveListing(listingId: string) {
  return action(async (user) => (await jobs.saveListing(user.id, String(listingId))).id);
}

export async function addJob(data: FormData) {
  return action(async (user) => {
    const input = jobs.pastedJob.parse(Object.fromEntries(["title", "company", "url", "description"].map((k) => [k, data.get(k) ?? ""])));
    return (await jobs.addPastedJob(user.id, input)).id;
  });
}

export async function setStatus(id: string, status: string) {
  return action((user) => jobs.setJobStatus(user.id, String(id), z.enum(["saved", "applied", "interviewing", "offer", "closed"]).parse(status)));
}

export async function saveNotes(id: string, notes: string) {
  return action((user) => jobs.setJobNotes(user.id, String(id), String(notes)));
}

export async function rematch(id: string) {
  return action((user) => jobs.rematch(user.id, String(id)));
}

export async function draftLetter(id: string) {
  return action((user) => jobs.draftCoverLetter(user.id, String(id)));
}

export async function saveLetter(id: string, text: string) {
  return action((user) => jobs.setCoverLetter(user.id, String(id), String(text)));
}

export async function deleteJob(id: string) {
  return action((user) => jobs.removeJob(user.id, String(id)));
}

"use server";

import { action } from "@/server/respond";
import * as portfolio from "@/server/services/portfolio";

export async function draftPortfolio() {
  return action((user) => portfolio.draftFromResume({ id: user.id, name: user.name }));
}

export async function savePortfolio(content: unknown) {
  return action((user) => portfolio.savePortfolio(user.id, portfolio.portfolioInput.parse(content)));
}

export async function saveSlug(slug: string) {
  return action((user) => portfolio.setSlug(user.id, String(slug)));
}

export async function publish(on: boolean) {
  return action((user) => portfolio.setPublished(user.id, Boolean(on)));
}

import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { databaseReady } from "../db";
import { getAuth } from ".";

/** The signed-in user for this request, or null. Checked against the database, once per request. */
export const currentUser = cache(async () => {
  // Headers first: that tells the build this page depends on the visitor, before a database is needed.
  const sent = await headers();
  if (!databaseReady) return null;
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: sent });
  return session?.user ?? null;
});

/** For pages. Sends visitors who aren't signed in to the sign-in page. */
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  return user;
}

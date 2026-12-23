import "server-only";
import { cache } from "react";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { databaseReady } from "../db";
import * as users from "../services/user";
import { signInReady } from "./ready";

/** What Clerk knows about someone, or null if the account is gone. */
async function fromClerk(clerkId: string): Promise<users.Identity | null> {
  try {
    const u = await (await clerkClient()).users.getUser(clerkId);
    const verified = u.emailAddresses.filter((e) => e.verification?.status === "verified").map((e) => e.emailAddress);
    const primary = u.primaryEmailAddress?.emailAddress;
    return {
      clerkId,
      name: u.fullName,
      email: primary && verified.includes(primary) ? primary : (verified[0] ?? null),
      phone: u.primaryPhoneNumber?.phoneNumber ?? null,
      image: u.hasImage ? u.imageUrl : null,
    };
  } catch (err) {
    if ((err as { status?: number }).status === 404) return null;
    throw err;
  }
}

/** The signed-in user for this request, or null. Clerk proves who it is; the row holds what they own. */
export const currentUser = cache(async () => {
  // Headers first: that tells the build this page depends on the visitor, before a database is needed.
  await headers();
  if (!databaseReady || !signInReady) return null;
  const { userId } = await auth();
  if (!userId) return null;
  const known = await users.findByClerkId(userId);
  if (known && !users.isStale(known)) return known;
  const identity = await fromClerk(userId);
  if (!identity) return null;
  if (known) return users.refresh(known.id, identity);
  // Clerk's own "delete account" would leave the data here behind. Settings has one that removes both.
  await (await clerkClient()).users.updateUser(userId, { deleteSelfEnabled: false });
  return users.connect(identity);
});

/** Reads name, email and phone from Clerk again now, for the page that shows them. */
export async function freshUser() {
  const user = await requireUser();
  const identity = user.clerkId ? await fromClerk(user.clerkId) : null;
  return (identity && (await users.refresh(user.id, identity))) ?? user;
}

/** For pages. Sends visitors who aren't signed in to the sign-in page. */
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  return user;
}

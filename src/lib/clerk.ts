/**
 * Which Clerk instance this build talks to. The publishable key is public and is written into the browser
 * code when the site is built, so a new key needs a redeploy.
 */
export const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";

/** Clerk's address for this instance, which the key spells out in base64: pk_live_<address>$ */
export function clerkHost(key = publishableKey) {
  const encoded = /^pk_(?:test|live)_(.+)$/.exec(key)?.[1];
  if (!encoded) return null;
  const host = atob(encoded).replace(/\$$/, "");
  return /^[a-z0-9.-]+$/i.test(host) ? host : null;
}

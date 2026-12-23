import { clerkHost } from "@/lib/clerk";

/** False until both Clerk keys are set. Pages still open; sign-in explains what's missing. */
export const signInReady = Boolean(clerkHost() && process.env.CLERK_SECRET_KEY?.trim());

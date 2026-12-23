import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { signInReady } from "@/server/auth/ready";

/**
 * Reads the Clerk session, and sends visitors without one to sign in, then back to where they were going.
 * This is a convenience: every page, action and API route checks who is asking itself.
 */
function toSignIn(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/dashboard")) return NextResponse.next();
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export default signInReady
  ? clerkMiddleware(async (auth, request) => {
      const { userId } = await auth();
      if (!userId) return toSignIn(request);
    })
  : toSignIn;

export const config = { matcher: ["/dashboard/:path*", "/sign-in/:path*", "/sign-up/:path*", "/api/:path*"] };

import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Sends visitors without a session cookie to the login page before anything
 * renders. This is only a shortcut: a cookie can be forged, so every page and
 * action also checks the session on the server.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const login = new URL("/login", request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

// Keep in step with the folders in src/app/(dashboard). A test compares them.
export const config = {
  matcher: [
    "/ai-studio/:path*",
    "/analytics/:path*",
    "/calendar/:path*",
    "/dashboard/:path*",
    "/notes/:path*",
    "/preparation/:path*",
    "/problems/:path*",
    "/revision/:path*",
    "/roadmaps/:path*",
    "/settings/:path*",
  ],
};

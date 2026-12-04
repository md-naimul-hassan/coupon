import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check for /admin: without a session cookie, go straight to the sign-in page.
 * The real check (is the session valid, who is the user) runs on the server in src/lib/auth/dal.ts.
 */
const SESSION_COOKIE = "couponcode_admin";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};

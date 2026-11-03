import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/api/admin/auth/login"]);

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");

  let authenticated = false;
  try {
    authenticated = Boolean(await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value));
  } catch (err) {
    // Misconfiguration (e.g. missing secret) — fail closed.
    console.error("[proxy] session verification failed:", err);
  }

  if (PUBLIC_ADMIN_PATHS.has(pathname)) {
    if (authenticated && pathname === "/admin/login") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return withNoIndex(NextResponse.next());
  }

  if (!authenticated) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", req.url);
    const next = pathname + search;
    if (next !== "/admin") loginUrl.searchParams.set("next", next);
    return NextResponse.redirect(loginUrl);
  }

  return withNoIndex(NextResponse.next());
}

function withNoIndex(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken, type SessionPayload } from "./session";

type AuthResult =
  | { session: SessionPayload; error?: never }
  | { session?: never; error: NextResponse };

/**
 * Guards admin API route handlers. The proxy already blocks unauthenticated
 * requests; this check is kept in every handler as defense in depth.
 *
 * For state-changing methods it also requires a same-origin `Origin` header,
 * which together with the SameSite cookie protects against CSRF.
 */
export async function requireAdmin(req: NextRequest): Promise<AuthResult> {
  const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !isSameOrigin(req)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { session };
}

export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

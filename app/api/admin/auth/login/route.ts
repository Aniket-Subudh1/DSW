import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/admin/auth";
import { verifyAdminPassword } from "@/lib/admin/password";
import { getClientIp, rateLimit, resetRateLimit } from "@/lib/admin/rate-limit";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/admin/session";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const limiterKey = `admin-login:${getClientIp(req.headers)}`;
  const limit = rateLimit(limiterKey, MAX_ATTEMPTS, WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let password: unknown;
  try {
    ({ password } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (typeof password !== "string" || password.length === 0 || password.length > 256) {
    return NextResponse.json({ error: "Password is required." }, { status: 400 });
  }

  try {
    if (!(await verifyAdminPassword(password))) {
      return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
    }

    resetRateLimit(limiterKey);
    const token = await createSessionToken(process.env.ADMIN_NAME?.trim() || "Admin");
    const res = NextResponse.json({ success: true });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error("[admin/login] error:", err);
    return NextResponse.json(
      { error: "Login is not configured correctly on the server." },
      { status: 500 }
    );
  }
}

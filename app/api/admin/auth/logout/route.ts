import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/admin/auth";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/admin/session";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return res;
}

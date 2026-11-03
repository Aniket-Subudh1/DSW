import { NextResponse, type NextRequest } from "next/server";
import { getClientIp, rateLimit } from "@/lib/admin/rate-limit";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { insertEvents } from "@/lib/analytics/repository";
import { parseUserAgent } from "@/lib/analytics/sources";
import { parseEventBatch } from "@/lib/analytics/validation";
import { visitorId } from "@/lib/analytics/visitor";

export const dynamic = "force-dynamic";

/** Small body cap: a batch is at most 20 short events. */
const MAX_BODY_BYTES = 16 * 1024;

const noContent = () => new NextResponse(null, { status: 204 });

/**
 * Receives tracker batches (sent with navigator.sendBeacon as text/plain JSON).
 * Always answers 204 for normal traffic so analytics can never break the site.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = rateLimit(`track:${ip}`, 120, 60 * 1000);
  if (!limit.allowed) return new NextResponse(null, { status: 429 });

  const ua = req.headers.get("user-agent") ?? "";
  const info = parseUserAgent(ua);
  if (info.bot) return noContent();

  // Don't count the team's own browsing.
  try {
    if (await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return noContent();
  } catch {
    // Missing session secret just means nobody can be an admin — keep tracking.
  }

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return new NextResponse(null, { status: 413 });

  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return new NextResponse(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const events = parseEventBatch(body);
  if (events.length === 0) return noContent();

  const country = req.headers.get("x-vercel-ip-country")?.slice(0, 2).toUpperCase();
  try {
    await insertEvents(events, {
      vid: visitorId(ip, ua),
      device: info.device,
      browser: info.browser,
      os: info.os,
      ...(country && /^[A-Z]{2}$/.test(country) && { country }),
    });
  } catch (err) {
    console.error("[track] failed to store events:", err);
  }
  return noContent();
}

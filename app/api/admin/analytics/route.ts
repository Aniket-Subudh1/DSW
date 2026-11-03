import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { getAnalyticsSummary } from "@/lib/analytics/repository";
import { isRange } from "@/lib/analytics/types";
import { isValidTimeZone } from "@/lib/leads/repository";

export const dynamic = "force-dynamic";

/** GET ?range=24h|7d|30d|90d&tz=Asia/Kolkata — dashboard summary. */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const params = req.nextUrl.searchParams;
  const rangeParam = params.get("range");
  const range = isRange(rangeParam) ? rangeParam : "7d";
  const tz = params.get("tz");
  const timeZone = tz && tz.length <= 64 && isValidTimeZone(tz) ? tz : "UTC";

  try {
    const summary = await getAnalyticsSummary(range, timeZone);
    return NextResponse.json(summary, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[admin/analytics] error:", err);
    return NextResponse.json({ error: "Failed to load analytics." }, { status: 500 });
  }
}

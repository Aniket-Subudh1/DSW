import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { getLeadStats, isValidTimeZone } from "@/lib/leads/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const tz = req.nextUrl.searchParams.get("tz");
  const timeZone = tz && tz.length <= 64 && isValidTimeZone(tz) ? tz : "UTC";

  try {
    const stats = await getLeadStats(timeZone);
    return NextResponse.json(stats, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[admin/stats] error:", err);
    return NextResponse.json({ error: "Failed to load stats." }, { status: 500 });
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { getApplicationStats } from "@/lib/hiring/applications-repository";
import { countOpenJobs } from "@/lib/hiring/jobs-repository";
import type { HiringStats } from "@/lib/hiring/types";
import { getLeadStats, isValidTimeZone } from "@/lib/leads/repository";

/** Hiring numbers are a bonus on the Overview; a failure here must not break lead stats. */
async function getHiringStats(): Promise<HiringStats | null> {
  try {
    const [openJobs, apps] = await Promise.all([countOpenJobs(), getApplicationStats()]);
    return { openJobs, ...apps };
  } catch (err) {
    console.error("[admin/stats] hiring stats error:", err);
    return null;
  }
}

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const tz = req.nextUrl.searchParams.get("tz");
  const timeZone = tz && tz.length <= 64 && isValidTimeZone(tz) ? tz : "UTC";

  try {
    const [stats, hiring] = await Promise.all([getLeadStats(timeZone), getHiringStats()]);
    return NextResponse.json({ ...stats, hiring }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[admin/stats] error:", err);
    return NextResponse.json({ error: "Failed to load stats." }, { status: 500 });
  }
}

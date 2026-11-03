import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { leadsToCsv, parseLeadQuery } from "@/lib/leads/query";
import { findAllLeads } from "@/lib/leads/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    const { q, status, type, revenue, stage, from, to } = parseLeadQuery(req.nextUrl.searchParams);
    const leads = await findAllLeads({ q, status, type, revenue, stage, from, to });
    const filename = `devsomeware-leads-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(leadsToCsv(leads), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[admin/leads/export] error:", err);
    return NextResponse.json({ error: "Failed to export leads." }, { status: 500 });
  }
}

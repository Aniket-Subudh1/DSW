import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { findAllApplications } from "@/lib/hiring/applications-repository";
import { applicationsToCsv, parseApplicationQuery } from "@/lib/hiring/query";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    const { q, status, jobId, from, to } = parseApplicationQuery(req.nextUrl.searchParams);
    const applications = await findAllApplications({ q, status, jobId, from, to });
    const filename = `devsomeware-applications-${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(applicationsToCsv(applications), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[admin/applications/export] error:", err);
    return NextResponse.json({ error: "Failed to export applications." }, { status: 500 });
  }
}

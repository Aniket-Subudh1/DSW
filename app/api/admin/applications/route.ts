import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { listApplications } from "@/lib/hiring/applications-repository";
import { parseApplicationQuery } from "@/lib/hiring/query";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    const result = await listApplications(parseApplicationQuery(req.nextUrl.searchParams));
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[admin/applications] list error:", err);
    return NextResponse.json({ error: "Failed to load applications." }, { status: 500 });
  }
}

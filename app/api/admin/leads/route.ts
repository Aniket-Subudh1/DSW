import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { parseLeadQuery } from "@/lib/leads/query";
import { listLeads } from "@/lib/leads/repository";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    const result = await listLeads(parseLeadQuery(req.nextUrl.searchParams));
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[admin/leads] list error:", err);
    return NextResponse.json({ error: "Failed to load leads." }, { status: 500 });
  }
}

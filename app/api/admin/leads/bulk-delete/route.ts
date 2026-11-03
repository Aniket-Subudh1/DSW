import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteLeads } from "@/lib/leads/repository";
import { BULK_DELETE_MAX, LEAD_ID_PATTERN } from "@/lib/leads/types";

export const dynamic = "force-dynamic";

/** POST { ids: string[] } — permanently deletes up to BULK_DELETE_MAX leads. */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  let ids: unknown;
  try {
    ({ ids } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > BULK_DELETE_MAX ||
    !ids.every((id) => typeof id === "string" && LEAD_ID_PATTERN.test(id))
  ) {
    return NextResponse.json(
      { error: `Provide between 1 and ${BULK_DELETE_MAX} valid lead ids.` },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteLeads([...new Set(ids as string[])]);
    return NextResponse.json({ deleted });
  } catch (err) {
    console.error("[admin/leads/bulk-delete] error:", err);
    return NextResponse.json({ error: "Failed to delete leads." }, { status: 500 });
  }
}

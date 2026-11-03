import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteApplications } from "@/lib/hiring/applications-repository";
import { APPLICATION_ID_PATTERN, BULK_DELETE_MAX } from "@/lib/hiring/query";

export const dynamic = "force-dynamic";

/** POST { ids: string[] } — permanently deletes applications and their resumes. */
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
    !ids.every((id) => typeof id === "string" && APPLICATION_ID_PATTERN.test(id))
  ) {
    return NextResponse.json(
      { error: `Provide between 1 and ${BULK_DELETE_MAX} valid application ids.` },
      { status: 400 }
    );
  }

  try {
    const deleted = await deleteApplications([...new Set(ids as string[])]);
    return NextResponse.json({ deleted });
  } catch (err) {
    console.error("[admin/applications/bulk-delete] error:", err);
    return NextResponse.json({ error: "Failed to delete applications." }, { status: 500 });
  }
}

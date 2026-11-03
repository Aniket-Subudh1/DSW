import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { readJsonObject } from "@/lib/admin/json";
import { deleteJob, getJob, updateJob, type JobUpdate } from "@/lib/hiring/jobs-repository";
import { isJobStatus, JOB_ID_PATTERN } from "@/lib/hiring/types";
import { parseJobInput } from "@/lib/hiring/validation";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const NO_STORE = { "Cache-Control": "no-store" };
const notFound = () => NextResponse.json({ error: "Job not found." }, { status: 404 });

async function resolveId(ctx: RouteContext): Promise<string | null> {
  const { id } = await ctx.params;
  return JOB_ID_PATTERN.test(id) ? id : null;
}

export async function GET(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const id = await resolveId(ctx);
  if (!id) return notFound();

  try {
    const job = await getJob(id);
    return job ? NextResponse.json({ job }, { headers: NO_STORE }) : notFound();
  } catch (err) {
    console.error("[admin/jobs/:id] get error:", err);
    return NextResponse.json({ error: "Failed to load job." }, { status: 500 });
  }
}

/**
 * PATCH { status } to open/close/unpublish, and/or the full job fields to edit.
 * Field edits must send the complete job (same shape as create).
 */
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const id = await resolveId(ctx);
  if (!id) return notFound();

  const body = await readJsonObject(req);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const update: JobUpdate = {};
  if (body.status !== undefined) {
    if (!isJobStatus(body.status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    update.status = body.status;
  }
  if (body.title !== undefined) {
    const input = parseJobInput(body);
    if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });
    update.input = input.value;
  }
  if (!update.status && !update.input) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  try {
    const job = await updateJob(id, update);
    return job ? NextResponse.json({ job }, { headers: NO_STORE }) : notFound();
  } catch (err) {
    console.error("[admin/jobs/:id] update error:", err);
    return NextResponse.json({ error: "Failed to update job." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const id = await resolveId(ctx);
  if (!id) return notFound();

  try {
    const result = await deleteJob(id);
    if (result === "not-found") return notFound();
    if (result === "has-applications") {
      return NextResponse.json(
        { error: "This job has applications. Close it instead so candidate data is kept." },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[admin/jobs/:id] delete error:", err);
    return NextResponse.json({ error: "Failed to delete job." }, { status: 500 });
  }
}

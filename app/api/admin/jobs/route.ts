import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { readJsonObject } from "@/lib/admin/json";
import { createJob, listJobs } from "@/lib/hiring/jobs-repository";
import { isJobStatus } from "@/lib/hiring/types";
import { parseJobInput } from "@/lib/hiring/validation";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  try {
    return NextResponse.json({ jobs: await listJobs() }, { headers: NO_STORE });
  } catch (err) {
    console.error("[admin/jobs] list error:", err);
    return NextResponse.json({ error: "Failed to load jobs." }, { status: 500 });
  }
}

/** POST { ...JobInput, status?: "draft" | "open" } */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const body = await readJsonObject(req);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const input = parseJobInput(body);
  if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });
  const status = isJobStatus(body.status) ? body.status : "draft";

  try {
    const job = await createJob(input.value, status);
    return NextResponse.json({ job }, { status: 201, headers: NO_STORE });
  } catch (err) {
    console.error("[admin/jobs] create error:", err);
    return NextResponse.json({ error: "Failed to create job." }, { status: 500 });
  }
}

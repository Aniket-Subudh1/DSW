import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { readJsonObject } from "@/lib/admin/json";
import {
  deleteApplications,
  getApplication,
  updateApplication,
  type ApplicationUpdate,
} from "@/lib/hiring/applications-repository";
import { APPLICATION_ID_PATTERN, isApplicationStatus } from "@/lib/hiring/types";
import { NOTE_MAX_LENGTH } from "@/lib/leads/types";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const NO_STORE = { "Cache-Control": "no-store" };
const notFound = () => NextResponse.json({ error: "Application not found." }, { status: 404 });

async function resolveId(ctx: RouteContext): Promise<string | null> {
  const { id } = await ctx.params;
  return APPLICATION_ID_PATTERN.test(id) ? id : null;
}

export async function GET(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const id = await resolveId(ctx);
  if (!id) return notFound();

  try {
    const application = await getApplication(id);
    return application ? NextResponse.json({ application }, { headers: NO_STORE }) : notFound();
  } catch (err) {
    console.error("[admin/applications/:id] get error:", err);
    return NextResponse.json({ error: "Failed to load application." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const id = await resolveId(ctx);
  if (!id) return notFound();

  const body = await readJsonObject(req);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });

  const update: ApplicationUpdate = {};
  if (body.status !== undefined) {
    if (!isApplicationStatus(body.status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    update.status = body.status;
  }
  if (body.note !== undefined) {
    const note = typeof body.note === "string" ? body.note.trim() : "";
    if (!note || note.length > NOTE_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Note must be between 1 and ${NOTE_MAX_LENGTH} characters.` },
        { status: 400 }
      );
    }
    update.addNote = note;
  }
  if (body.removeNoteId !== undefined) {
    if (typeof body.removeNoteId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.removeNoteId)) {
      return NextResponse.json({ error: "Invalid note id." }, { status: 400 });
    }
    update.removeNoteId = body.removeNoteId;
  }
  if (!update.status && !update.addNote && !update.removeNoteId) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  try {
    const application = await updateApplication(id, update, auth.session.sub);
    return application ? NextResponse.json({ application }, { headers: NO_STORE }) : notFound();
  } catch (err) {
    console.error("[admin/applications/:id] update error:", err);
    return NextResponse.json({ error: "Failed to update application." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;
  const id = await resolveId(ctx);
  if (!id) return notFound();

  try {
    return (await deleteApplications([id])) === 1
      ? NextResponse.json({ success: true })
      : notFound();
  } catch (err) {
    console.error("[admin/applications/:id] delete error:", err);
    return NextResponse.json({ error: "Failed to delete application." }, { status: 500 });
  }
}

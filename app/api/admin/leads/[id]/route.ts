import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteLead, getLead, updateLead, type LeadUpdate } from "@/lib/leads/repository";
import { isLeadStatus, LEAD_ID_PATTERN, NOTE_MAX_LENGTH } from "@/lib/leads/types";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const NO_STORE = { "Cache-Control": "no-store" };

async function resolveId(ctx: RouteContext): Promise<string | null> {
  const { id } = await ctx.params;
  return LEAD_ID_PATTERN.test(id) ? id : null;
}

const notFound = () => NextResponse.json({ error: "Lead not found." }, { status: 404 });

export async function GET(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const id = await resolveId(ctx);
  if (!id) return notFound();

  try {
    const lead = await getLead(id);
    return lead ? NextResponse.json({ lead }, { headers: NO_STORE }) : notFound();
  } catch (err) {
    console.error("[admin/leads/:id] get error:", err);
    return NextResponse.json({ error: "Failed to load lead." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const id = await resolveId(ctx);
  if (!id) return notFound();

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const update: LeadUpdate = {};

  if (body.status !== undefined) {
    if (!isLeadStatus(body.status)) {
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
    const lead = await updateLead(id, update, auth.session.sub);
    return lead ? NextResponse.json({ lead }, { headers: NO_STORE }) : notFound();
  } catch (err) {
    console.error("[admin/leads/:id] update error:", err);
    return NextResponse.json({ error: "Failed to update lead." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const id = await resolveId(ctx);
  if (!id) return notFound();

  try {
    return (await deleteLead(id)) ? NextResponse.json({ success: true }) : notFound();
  } catch (err) {
    console.error("[admin/leads/:id] delete error:", err);
    return NextResponse.json({ error: "Failed to delete lead." }, { status: 500 });
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { getApplication } from "@/lib/hiring/applications-repository";
import { getResumeUrl, isResumeKey } from "@/lib/hiring/resumes";
import { APPLICATION_ID_PATTERN } from "@/lib/hiring/types";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const notFound = () => NextResponse.json({ error: "Resume not found." }, { status: 404 });

/**
 * Checks the admin session, then redirects to a short-lived presigned S3 link.
 * PDFs open inline (for the dashboard preview) unless `?download=1` is passed.
 */
export async function GET(req: NextRequest, ctx: RouteContext) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  const { id } = await ctx.params;
  if (!APPLICATION_ID_PATTERN.test(id)) return notFound();

  try {
    const application = await getApplication(id);
    const resume = application?.resume;
    if (!resume || !isResumeKey(resume.key)) return notFound();

    const inline =
      resume.contentType === "application/pdf" && !req.nextUrl.searchParams.has("download");
    const url = await getResumeUrl(resume.key, {
      filename: resume.filename,
      contentType: resume.contentType,
      inline,
    });

    const res = NextResponse.redirect(url, 302);
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("Referrer-Policy", "no-referrer");
    return res;
  } catch (err) {
    console.error("[admin/applications/:id/resume] error:", err);
    return NextResponse.json({ error: "Failed to load resume." }, { status: 500 });
  }
}

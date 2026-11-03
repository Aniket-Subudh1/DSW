import { NextResponse, type NextRequest } from "next/server";
import { getClientIp, rateLimit } from "@/lib/admin/rate-limit";
import {
  emailButton,
  emailLayout,
  emailTableRows,
  escapeHtml,
  getMailConfig,
  headerSafe,
} from "@/lib/email";
import { hasRecentApplication, insertApplication } from "@/lib/hiring/applications-repository";
import { getOpenJobById } from "@/lib/hiring/jobs-repository";
import { buildResumeKey, deleteResumes, uploadResume } from "@/lib/hiring/resumes";
import { JOB_ID_PATTERN, RESUME_MAX_BYTES, type Application } from "@/lib/hiring/types";
import { parseApplicationFields, validateResume } from "@/lib/hiring/validation";
import { absoluteUrl } from "@/lib/seo";
import { recordConversion } from "@/lib/analytics/repository";
import { parseAttribution } from "@/lib/analytics/validation";

export const dynamic = "force-dynamic";

/** Resume cap plus room for the text fields and multipart framing. */
const MAX_BODY_BYTES = RESUME_MAX_BYTES + 64 * 1024;

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

function safeJson(value: FormDataEntryValue | null): unknown {
  if (typeof value !== "string" || value.length > 2000) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

export async function POST(req: NextRequest) {
  const limit = rateLimit(`hire-apply:${getClientIp(req.headers)}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many applications from this network. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return bad("Resume must be 4 MB or smaller.", 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Invalid form submission.");
  }

  // Honeypot: real users never see or fill this field. Pretend success for bots.
  const honeypot = form.get("website");
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return NextResponse.json({ success: true });
  }

  const jobId = form.get("jobId");
  if (typeof jobId !== "string" || !JOB_ID_PATTERN.test(jobId)) {
    return bad("This role is no longer accepting applications.", 404);
  }

  const fields = parseApplicationFields((key) => form.get(key));
  const attribution = parseAttribution(safeJson(form.get("attribution")));
  if (!fields.ok) return bad(fields.error);

  const file = form.get("resume");
  if (!(file instanceof File) || file.size === 0) return bad("Please attach your resume.");
  if (file.size > RESUME_MAX_BYTES) return bad("Resume must be 4 MB or smaller.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const resume = validateResume(bytes, file.name);
  if (!resume.ok) return bad(resume.error);

  let uploadedKey: string | null = null;
  try {
    const job = await getOpenJobById(jobId);
    if (!job) return bad("This role is no longer accepting applications.", 404);

    if (await hasRecentApplication(job.id, fields.value.email)) {
      return bad(
        "You've already applied for this role recently. We'll be in touch if there's a fit.",
        409
      );
    }

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    uploadedKey = await uploadResume(bytes, buildResumeKey(job.id, id, resume.value.filename), {
      contentType: resume.value.contentType,
      applicationId: id,
      jobId: job.id,
    });

    const application: Application = {
      id,
      jobId: job.id,
      jobTitle: job.title,
      status: "new",
      ...fields.value,
      resume: { key: uploadedKey, ...resume.value },
      notes: [],
      submittedAt: new Date().toISOString(),
      ...(attribution && { attribution }),
    };
    await insertApplication(application);
    uploadedKey = null; // Saved — don't clean it up below.
    await recordConversion("apply", `/hire/${job.slug}`, attribution);

    await sendEmails(application);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[hire/apply] error:", err);
    if (uploadedKey) await deleteResumes([uploadedKey]);
    return bad("Something went wrong. Please try again.", 500);
  }
}

/** Admin alert + candidate confirmation. Failures are logged, never shown to the applicant. */
async function sendEmails(app: Application) {
  const mail = getMailConfig();
  if (!mail) return;

  const rows: [string, string][] = [
    ["Role", app.jobTitle],
    ["Name", app.name],
    ["Email", app.email],
    ["Phone", app.phone],
    ...(app.location ? [["Location", app.location] as [string, string]] : []),
    ...(app.experienceYears !== undefined
      ? [["Experience", `${app.experienceYears} yrs`] as [string, string]]
      : []),
    ...(app.linkedin ? [["LinkedIn", app.linkedin] as [string, string]] : []),
    ...(app.portfolio ? [["Portfolio", app.portfolio] as [string, string]] : []),
    ...(app.coverNote ? [["Cover note", app.coverNote] as [string, string]] : []),
    ["Resume", app.resume.filename],
    ["Submitted At", app.submittedAt],
  ];

  const adminMail = mail.transporter.sendMail({
    from: `"Devsomeware Hiring" <${mail.from}>`,
    to: mail.notifyTo,
    replyTo: app.email,
    subject: headerSafe(`[DSW Hiring] ${app.name} applied for ${app.jobTitle}`),
    html: emailLayout({
      title: "New Job Application",
      body: `<table style="width:100%;border-collapse:collapse;font-size:14px;">${emailTableRows(rows)}</table>`,
      footer:
        emailButton(absoluteUrl(`/admin/hiring/applications/${app.id}`), "Review in dashboard") +
        emailButton(`mailto:${encodeURIComponent(app.email)}`, `Reply to ${app.name}`, false),
    }),
  });

  const firstName = app.name.split(/\s+/)[0] || app.name;
  const candidateMail = mail.transporter.sendMail({
    from: `"Devsomeware Careers" <${mail.from}>`,
    to: app.email,
    replyTo: mail.notifyTo,
    subject: headerSafe(`We received your application — ${app.jobTitle}`),
    html: emailLayout({
      title: "Application received",
      body: `<div style="padding:0 28px;color:#ddd;font-size:14px;line-height:1.7;">
        <p style="margin:0 0 12px;">Hi ${escapeHtml(firstName)},</p>
        <p style="margin:0 0 12px;">Thanks for applying for the <strong style="color:#fff;">${escapeHtml(app.jobTitle)}</strong> role at Devsomeware. Our team reviews every application personally.</p>
        <p style="margin:0 0 12px;">If your profile is a good match, we'll reach out to you at this email address to set up a conversation. Either way, we'll do our best to let you know.</p>
        <p style="margin:0;color:#888;">— Team Devsomeware</p>
      </div>`,
      footer: emailButton(absoluteUrl("/hire"), "See other open roles"),
    }),
  });

  const results = await Promise.allSettled([adminMail, candidateMail]);
  for (const r of results) {
    if (r.status === "rejected") console.error("[hire/apply] email failed:", r.reason);
  }
}

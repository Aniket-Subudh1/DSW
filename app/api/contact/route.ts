import { NextRequest, NextResponse } from "next/server";
import getMongoClient from "@/lib/mongodb";
import { getClientIp, rateLimit } from "@/lib/admin/rate-limit";
import { safeHttpUrl } from "@/lib/leads/types";
import { absoluteUrl } from "@/lib/seo";
import { recordConversion } from "@/lib/analytics/repository";
import { parseAttribution } from "@/lib/analytics/validation";
import { emailButton, emailLayout, emailTableRows, getMailConfig, headerSafe } from "@/lib/email";

function sanitize(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, 1000).replace(/[<>]/g, "");
}

export async function POST(req: NextRequest) {
  try {
    const limit = rateLimit(`contact:${getClientIp(req.headers)}`, 5, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    // Honeypot: real users never see or fill this field. Pretend success for bots.
    if (typeof body.website === "string" && body.website.trim() !== "") {
      return NextResponse.json({ success: true });
    }

    const name = sanitize(body.name);
    const email = sanitize(body.email);
    const company = sanitize(body.company);
    const role = sanitize(body.role);
    const type = sanitize(body.type);
    const phone = sanitize(body.phone);
    const revenue = sanitize(body.revenue);
    const stage = sanitize(body.stage);
    const linkedin = safeHttpUrl(sanitize(body.linkedin)) ?? "";
    const message = sanitize(body.message);
    const attribution = parseAttribution(body.attribution);

    if (!name || !email || !company || !role) {
      return NextResponse.json(
        { error: "Name, email, company and role are required." },
        { status: 400 }
      );
    }

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email)) {
      return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    }

    const submission = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: type === "startup" ? "startup" : "enterprise",
      status: "new",
      name,
      email,
      company,
      role,
      ...(phone && { phone }),
      ...(revenue && { revenue }),
      ...(stage && { stage }),
      ...(linkedin && { linkedin }),
      ...(message && { message }),
      notes: [],
      submittedAt: new Date().toISOString(),
      ...(attribution && { attribution }),
    };

    const client = await getMongoClient();
    await client.db().collection("submissions").insertOne(submission);
    await recordConversion(
      "lead",
      submission.type === "startup" ? "/startup" : "/contact",
      attribution
    );

    const mail = getMailConfig();
    if (mail) {
      const rows: [string, string][] = [
        ["Name", name],
        ["Email", email],
        ["Company", company],
        ["Role", role],
        ...(phone ? [["Phone", phone] as [string, string]] : []),
        ...(revenue ? [["Revenue", revenue] as [string, string]] : []),
        ...(stage ? [["Stage", stage] as [string, string]] : []),
        ...(linkedin ? [["LinkedIn", linkedin] as [string, string]] : []),
        ...(message ? [["Message", message] as [string, string]] : []),
        ["Submission ID", submission.id],
        ["Submitted At", submission.submittedAt],
      ];

      const html = emailLayout({
        title: "New Contact Submission",
        body: `<table style="width:100%;border-collapse:collapse;font-size:14px;">${emailTableRows(rows)}</table>`,
        footer:
          emailButton(`mailto:${encodeURIComponent(email)}`, `Reply to ${name}`) +
          emailButton(absoluteUrl(`/admin/leads/${submission.id}`), "Open in dashboard", false),
      });

      // The lead is already saved; a failed notification must not tell the visitor
      // their submission failed (they'd retry and create duplicates).
      try {
        await mail.transporter.sendMail({
          from: `"Devsomeware Contact" <${mail.from}>`,
          to: mail.notifyTo,
          replyTo: email,
          subject: headerSafe(`[DSW] New enquiry from ${name} — ${company}`),
          html,
        });
      } catch (err) {
        console.error("[contact/route] email failed (lead was saved):", submission.id, err);
      }
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[contact/route] error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

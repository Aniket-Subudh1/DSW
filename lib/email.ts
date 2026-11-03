import nodemailer, { type Transporter } from "nodemailer";

/** Escapes text for safe interpolation into HTML email bodies. */
export function escapeHtml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Removes CR/LF so user input can't inject extra email headers. */
export function headerSafe(val: string): string {
  return val.replace(/[\r\n]+/g, " ");
}

interface MailConfig {
  transporter: Transporter;
  from: string;
  notifyTo: string;
}

let cached: MailConfig | null | undefined;

/** Returns the SMTP config, or null when SMTP isn't configured (emails are then skipped). */
export function getMailConfig(): MailConfig | null {
  if (cached !== undefined) return cached;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    cached = null;
    return cached;
  }

  cached = {
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    }),
    from: user,
    notifyTo: process.env.NOTIFY_TO ?? user,
  };
  return cached;
}

/** Renders key/value rows for the dark email template. Values are escaped here. */
export function emailTableRows(rows: [string, string][]): string {
  return rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px;font-weight:600;color:#aaa;white-space:nowrap;border-bottom:1px solid #222;">${escapeHtml(k)}</td>` +
        `<td style="padding:6px 12px;color:#fff;border-bottom:1px solid #222;white-space:pre-wrap;">${escapeHtml(v)}</td></tr>`
    )
    .join("");
}

export function emailButton(href: string, label: string, primary = true): string {
  const style = primary
    ? "display:inline-block;padding:10px 20px;background:#fff;color:#000;border-radius:8px;font-weight:600;font-size:13px;text-decoration:none;"
    : "display:inline-block;margin-left:8px;padding:10px 20px;border:1px solid #333;color:#fff;border-radius:8px;font-weight:600;font-size:13px;text-decoration:none;";
  return `<a href="${escapeHtml(href)}" style="${style}">${escapeHtml(label)}</a>`;
}

/**
 * Wraps content in the Devsomeware dark email layout.
 * `title` is escaped; `body` and `footer` must already be safe HTML.
 */
export function emailLayout({
  title,
  body,
  footer,
}: {
  title: string;
  body: string;
  footer?: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:system-ui,sans-serif;">
  <div style="max-width:580px;margin:32px auto;background:#111;border:1px solid #222;border-radius:12px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#1a1a2e 0%,#16213e 100%);padding:24px 28px;border-bottom:1px solid #222;">
      <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#555;">Devsomeware</p>
      <h1 style="margin:6px 0 0;font-size:20px;color:#fff;">${escapeHtml(title)}</h1>
    </div>
    <div style="padding:20px 0;">
      ${body}
    </div>${
      footer
        ? `
    <div style="padding:16px 28px;border-top:1px solid #222;">
      ${footer}
    </div>`
        : ""
    }
  </div>
</body>
</html>`;
}

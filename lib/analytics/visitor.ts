import { createHash, createHmac, randomBytes } from "node:crypto";

/**
 * Cookieless unique-visitor id: sha256(daily salt + IP + user agent).
 *
 * The salt is derived from a server secret and the UTC date, so the id
 * changes every day, can't be linked across days, and can't be reversed to
 * an IP address. The raw IP is never stored.
 */

// Fallback for setups without ADMIN_SESSION_SECRET: random per process, still rotates daily.
const fallbackSecret = randomBytes(32).toString("hex");

function dailySalt(date: Date): string {
  const secret = process.env.ADMIN_SESSION_SECRET || fallbackSecret;
  return createHmac("sha256", secret)
    .update(`analytics-visitor:${date.toISOString().slice(0, 10)}`)
    .digest("hex");
}

export function visitorId(ip: string, userAgent: string, date: Date = new Date()): string {
  return createHash("sha256")
    .update(`${dailySalt(date)}|${ip}|${userAgent}`)
    .digest("base64url")
    .slice(0, 22);
}

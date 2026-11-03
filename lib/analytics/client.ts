"use client";

/**
 * Browser side of the analytics: session/attribution state and the event
 * queue. Cookieless — the only thing stored is a per-tab session record in
 * sessionStorage, which the browser deletes when the tab closes.
 */
import { classifySource, hostOf } from "./sources";
import { LIMITS, type Attribution, type ClientEvent, type ClientEventType } from "./types";

const SESSION_KEY = "dsw_a_session";
const ENDPOINT = "/api/track";

export function randomId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0"))
    .join("")
    .slice(0, 20);
}

/** True when this visit must not be tracked (privacy signal, automation, admin area). */
export function trackingDisabled(): boolean {
  if (typeof window === "undefined") return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; webdriver?: boolean };
  return (
    nav.webdriver === true ||
    nav.globalPrivacyControl === true ||
    nav.doNotTrack === "1" ||
    location.pathname.startsWith("/admin")
  );
}

function readSession(): Attribution | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    return null;
  }
}

let memorySession: Attribution | null = null;

/**
 * Returns this tab's session, creating it on the first page view. The source
 * is decided once per session (first touch), so moving between pages doesn't
 * turn a Google visit into "Direct".
 */
export function getSession(): { session: Attribution; isNew: boolean } {
  const existing = memorySession ?? readSession();
  if (existing) {
    memorySession = existing;
    return { session: existing, isNew: false };
  }

  const params = new URLSearchParams(location.search);
  const utmSource = params.get("utm_source")?.slice(0, LIMITS.utm) || undefined;
  const utmMedium = params.get("utm_medium")?.slice(0, LIMITS.utm) || undefined;
  const utmCampaign = params.get("utm_campaign")?.slice(0, LIMITS.utm) || undefined;
  const { source, channel } = classifySource({
    referrer: document.referrer,
    utmSource,
    siteHost: location.hostname,
  });
  const referrerHost = hostOf(document.referrer);

  const session: Attribution = {
    sid: randomId(),
    source,
    channel,
    landingPage: location.pathname,
    ...(referrerHost &&
      referrerHost !== location.hostname.replace(/^www\./, "") && { referrerHost }),
    ...(utmSource && { utmSource }),
    ...(utmMedium && { utmMedium }),
    ...(utmCampaign && { utmCampaign }),
  };
  memorySession = session;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Private mode / storage disabled — keep it in memory for this page.
  }
  return { session, isNew: true };
}

/** Attribution to attach to form submissions (contact, startup, job applications). */
export function getAttribution(): Attribution | undefined {
  if (trackingDisabled()) return undefined;
  try {
    return getSession().session;
  } catch {
    return undefined;
  }
}

/* ── Queue ────────────────────────────────────────────────────────────── */

const queue: ClientEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function send(events: ClientEvent[]) {
  const body = JSON.stringify({ events });
  try {
    // text/plain keeps it a "simple" request (no CORS preflight) and works with sendBeacon.
    const blob = new Blob([body], { type: "text/plain" });
    if (navigator.sendBeacon?.(ENDPOINT, blob)) return;
  } catch {
    // fall through to fetch
  }
  void fetch(ENDPOINT, {
    method: "POST",
    body,
    keepalive: true,
    headers: { "Content-Type": "text/plain" },
    credentials: "same-origin",
  }).catch(() => {});
}

export function flush() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  while (queue.length) send(queue.splice(0, LIMITS.batch));
}

export function track(
  type: ClientEventType,
  pv: string,
  data: Partial<Omit<ClientEvent, "type" | "sid" | "pv" | "path" | "source" | "channel">> = {},
  path: string = location.pathname
) {
  if (trackingDisabled()) return;
  const { session } = getSession();
  queue.push({
    type,
    sid: session.sid,
    pv,
    path: path.slice(0, LIMITS.path),
    source: session.source,
    channel: session.channel,
    ...data,
  });
  if (queue.length >= LIMITS.batch) flush();
  else if (!timer) timer = setTimeout(flush, 2000);
}

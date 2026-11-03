/**
 * Validation for untrusted analytics input (tracker batches and the
 * attribution attached to form submissions). Pure — unit-tested.
 */
import {
  EVENT_TYPES,
  isChannel,
  isCtaKind,
  LIMITS,
  type Attribution,
  type ClientEvent,
  type ClientEventType,
} from "./types";

const ID_RE = /^[A-Za-z0-9_-]{8,40}$/;

function str(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  // Strip control characters and collapse whitespace.
  const clean = value
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean ? clean.slice(0, max) : undefined;
}

/** Only same-site paths like "/services" — never absolute URLs or `javascript:`. */
export function cleanPath(value: unknown): string | undefined {
  const s = str(value, LIMITS.path);
  if (!s || !s.startsWith("/") || s.startsWith("//") || s.includes("\\")) return undefined;
  return s.split(/[?#]/)[0] || "/";
}

function int(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function cleanEvent(raw: unknown): ClientEvent | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const e = raw as Record<string, unknown>;
  if (!(EVENT_TYPES as readonly string[]).includes(e.type as string)) return null;
  const type = e.type as ClientEventType;

  const sid = typeof e.sid === "string" && ID_RE.test(e.sid) ? e.sid : null;
  const pv = typeof e.pv === "string" && ID_RE.test(e.pv) ? e.pv : null;
  const path = cleanPath(e.path);
  if (!sid || !pv || !path) return null;

  const event: ClientEvent = {
    type,
    sid,
    pv,
    path,
    source: str(e.source, LIMITS.source) ?? "Direct",
    channel: isChannel(e.channel) ? e.channel : "direct",
  };

  switch (type) {
    case "pageview": {
      event.landing = e.landing === true;
      const referrerHost = str(e.referrerHost, LIMITS.host);
      const utmSource = str(e.utmSource, LIMITS.utm);
      const utmMedium = str(e.utmMedium, LIMITS.utm);
      const utmCampaign = str(e.utmCampaign, LIMITS.utm);
      if (referrerHost) event.referrerHost = referrerHost;
      if (utmSource) event.utmSource = utmSource;
      if (utmMedium) event.utmMedium = utmMedium;
      if (utmCampaign) event.utmCampaign = utmCampaign;
      break;
    }
    case "scroll": {
      const depth = int(e.depth, 0, 100);
      if (depth === undefined) return null;
      event.depth = depth;
      break;
    }
    case "engage": {
      const ms = int(e.ms, 0, LIMITS.maxEngagedMs);
      if (ms === undefined) return null;
      event.ms = ms;
      const depth = int(e.depth, 0, 100);
      if (depth !== undefined) event.depth = depth;
      break;
    }
    case "section": {
      const section = str(e.section, 30);
      if (!section || !/^[a-z0-9-]+$/.test(section)) return null;
      event.section = section;
      break;
    }
    case "cta": {
      if (!isCtaKind(e.kind)) return null;
      event.kind = e.kind;
      event.label = str(e.label, LIMITS.label) ?? "";
      const section = str(e.section, 30);
      if (section && /^[a-z0-9-]+$/.test(section)) event.section = section;
      break;
    }
  }
  return event;
}

/** Parses a tracker batch. Invalid events are dropped; at most LIMITS.batch are kept. */
export function parseEventBatch(body: unknown): ClientEvent[] {
  const list =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as { events?: unknown }).events
      : undefined;
  if (!Array.isArray(list)) return [];
  const events: ClientEvent[] = [];
  for (const raw of list.slice(0, LIMITS.batch)) {
    const event = cleanEvent(raw);
    if (event) events.push(event);
  }
  return events;
}

/** Validates the attribution a form sends along with a lead / application. */
export function parseAttribution(raw: unknown): Attribution | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const a = raw as Record<string, unknown>;
  const sid = typeof a.sid === "string" && ID_RE.test(a.sid) ? a.sid : undefined;
  const source = str(a.source, LIMITS.source);
  if (!sid || !source) return undefined;
  const attribution: Attribution = {
    sid,
    source,
    channel: isChannel(a.channel) ? a.channel : "direct",
    landingPage: cleanPath(a.landingPage) ?? "/",
  };
  const referrerHost = str(a.referrerHost, LIMITS.host);
  const utmSource = str(a.utmSource, LIMITS.utm);
  const utmMedium = str(a.utmMedium, LIMITS.utm);
  const utmCampaign = str(a.utmCampaign, LIMITS.utm);
  if (referrerHost) attribution.referrerHost = referrerHost;
  if (utmSource) attribution.utmSource = utmSource;
  if (utmMedium) attribution.utmMedium = utmMedium;
  if (utmCampaign) attribution.utmCampaign = utmCampaign;
  return attribution;
}

import type { Collection, Document } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import {
  CTA_KINDS,
  DEVICES,
  HOME_SECTIONS,
  isChannel,
  type AnalyticsSummary,
  type Attribution,
  type Channel,
  type ClientEvent,
  type CtaKind,
  type Device,
  type EventType,
  type HomeSection,
  type Kpis,
  type Range,
} from "./types";

const COLLECTION = "analytics_events";
/** Raw events are kept ~13 months, then MongoDB deletes them automatically. */
const RETENTION_SECONDS = 400 * 24 * 60 * 60;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Stored shape. `ts` is a real Date so the TTL index and date grouping work. */
export interface EventDocument {
  ts: Date;
  type: EventType;
  sid: string;
  pv?: string;
  /** Daily-rotating anonymous visitor hash (pageviews only). */
  vid?: string;
  path: string;
  source: string;
  channel: Channel;
  landing?: boolean;
  referrerHost?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  depth?: number;
  ms?: number;
  section?: string;
  kind?: CtaKind;
  label?: string;
  device?: Device;
  browser?: string;
  os?: string;
  country?: string;
}

let indexesReady: Promise<void> | null = null;

async function getCollection(): Promise<Collection<EventDocument>> {
  const client = await getMongoClient();
  const collection = client.db().collection<EventDocument>(COLLECTION);
  if (!indexesReady) {
    indexesReady = collection
      .createIndexes([
        { key: { ts: 1 }, name: "ts_ttl", expireAfterSeconds: RETENTION_SECONDS },
        { key: { type: 1, ts: -1 }, name: "type_1_ts_-1" },
        { key: { path: 1, ts: -1 }, name: "path_1_ts_-1" },
      ])
      .then(() => undefined)
      .catch((err) => {
        console.error("[analytics] failed to ensure indexes:", err);
        indexesReady = null;
      });
  }
  await indexesReady;
  return collection;
}

export interface RequestContext {
  vid: string;
  device: Device;
  browser: string;
  os: string;
  country?: string;
}

/** Stores a validated tracker batch, enriched with server-side context. */
export async function insertEvents(events: ClientEvent[], ctx: RequestContext): Promise<void> {
  if (events.length === 0) return;
  const collection = await getCollection();
  const ts = new Date();
  await collection.insertMany(
    events.map((e) => ({
      ...e,
      ts,
      ...(e.type === "pageview" && {
        vid: ctx.vid,
        device: ctx.device,
        browser: ctx.browser,
        os: ctx.os,
        ...(ctx.country && { country: ctx.country }),
      }),
    })),
    { ordered: false }
  );
}

/** Records a lead / job application against the session that produced it. Never throws. */
export async function recordConversion(
  type: "lead" | "apply",
  path: string,
  attribution: Attribution | undefined
): Promise<void> {
  if (!attribution) return;
  try {
    const collection = await getCollection();
    await collection.insertOne({
      ts: new Date(),
      type,
      sid: attribution.sid,
      path,
      source: attribution.source,
      channel: attribution.channel,
    });
  } catch (err) {
    console.error("[analytics] failed to record conversion:", err);
  }
}

/* ── Dashboard ────────────────────────────────────────────────────────── */

const RANGE_MS: Record<Range, number> = {
  "24h": DAY_MS,
  "7d": 7 * DAY_MS,
  "30d": 30 * DAY_MS,
  "90d": 90 * DAY_MS,
};

const count = (facet: { n: number }[] | undefined) => facet?.[0]?.n ?? 0;

async function countIsoRange(collection: string, field: string, from: Date, to: Date) {
  const client = await getMongoClient();
  return client
    .db()
    .collection(collection)
    .countDocuments({ [field]: { $gte: from.toISOString(), $lt: to.toISOString() } });
}

/** Headline numbers for a window (used for the current and the previous period). */
async function getKpis(from: Date, to: Date): Promise<Kpis> {
  const collection = await getCollection();
  const [[facets], leads, applications] = await Promise.all([
    collection
      .aggregate<Record<string, { n: number }[]>>([
        { $match: { ts: { $gte: from, $lt: to } } },
        {
          $facet: {
            visitors: [
              { $match: { type: "pageview" } },
              // vid already rotates daily, so this counts "unique visitors per day", summed.
              { $group: { _id: "$vid" } },
              { $count: "n" },
            ],
            sessions: [
              { $match: { type: "pageview" } },
              { $group: { _id: "$sid" } },
              { $count: "n" },
            ],
            pageviews: [{ $match: { type: "pageview" } }, { $count: "n" }],
            ctaClicks: [{ $match: { type: "cta" } }, { $count: "n" }],
            engaged: [
              { $match: { type: "engage" } },
              { $group: { _id: "$pv", ms: { $max: "$ms" } } },
              { $match: { ms: { $gt: 0 } } },
              { $group: { _id: null, n: { $avg: "$ms" } } },
            ],
          },
        },
      ])
      .toArray(),
    countIsoRange("submissions", "submittedAt", from, to),
    countIsoRange("applications", "submittedAt", from, to),
  ]);

  return {
    visitors: count(facets?.visitors),
    sessions: count(facets?.sessions),
    pageviews: count(facets?.pageviews),
    ctaClicks: count(facets?.ctaClicks),
    leads,
    applications,
    avgEngagedMs: Math.round(count(facets?.engaged)),
  };
}

export async function getAnalyticsSummary(
  range: Range,
  timeZone: string
): Promise<AnalyticsSummary> {
  const to = new Date();
  const from = new Date(to.getTime() - RANGE_MS[range]);
  const prevFrom = new Date(from.getTime() - RANGE_MS[range]);
  const collection = await getCollection();

  type Row = Document & { _id: unknown };
  const [kpis, previous, [f]] = await Promise.all([
    getKpis(from, to),
    getKpis(prevFrom, from),
    collection
      .aggregate<Record<string, Row[]>>([
        { $match: { ts: { $gte: from, $lt: to } } },
        {
          $facet: {
            daily: [
              { $match: { type: "pageview" } },
              {
                $group: {
                  _id: {
                    day: { $dateToString: { date: "$ts", format: "%Y-%m-%d", timezone: timeZone } },
                    vid: "$vid",
                  },
                },
              },
              { $group: { _id: "$_id.day", n: { $sum: 1 } } },
            ],
            sources: [
              { $match: { type: "pageview", landing: true } },
              {
                $group: {
                  _id: { source: "$source", channel: "$channel" },
                  sessions: { $sum: 1 },
                  vids: { $addToSet: "$vid" },
                },
              },
              { $project: { sessions: 1, visitors: { $size: "$vids" } } },
              { $sort: { sessions: -1 } },
              { $limit: 30 },
            ],
            sourceCtas: [
              { $match: { type: "cta" } },
              { $group: { _id: "$source", n: { $sum: 1 } } },
            ],
            sourceLeads: [
              { $match: { type: "lead" } },
              { $group: { _id: "$source", n: { $sum: 1 } } },
            ],
            pageViews: [
              { $match: { type: "pageview" } },
              { $group: { _id: "$path", n: { $sum: 1 } } },
              { $sort: { n: -1 } },
              { $limit: 20 },
            ],
            pageDepth: [
              { $match: { type: { $in: ["scroll", "engage"] } } },
              {
                $group: {
                  _id: "$pv",
                  path: { $first: "$path" },
                  depth: { $max: "$depth" },
                  ms: { $max: "$ms" },
                },
              },
              {
                $group: {
                  _id: "$path",
                  depthSum: { $sum: { $ifNull: ["$depth", 0] } },
                  bottom: { $sum: { $cond: [{ $gte: ["$depth", 100] }, 1, 0] } },
                  msAvg: { $avg: "$ms" },
                },
              },
            ],
            homeViews: [{ $match: { type: "pageview", path: "/" } }, { $count: "n" }],
            sections: [
              { $match: { type: "section", path: "/" } },
              { $group: { _id: { section: "$section", pv: "$pv" } } },
              { $group: { _id: "$_id.section", n: { $sum: 1 } } },
            ],
            fSessions: [
              { $match: { type: "pageview" } },
              { $group: { _id: "$sid" } },
              { $count: "n" },
            ],
            fContact: [
              { $match: { type: "pageview", path: { $in: ["/contact", "/startup"] } } },
              { $group: { _id: "$sid" } },
              { $count: "n" },
            ],
            fCta: [{ $match: { type: "cta" } }, { $group: { _id: "$sid" } }, { $count: "n" }],
            fLead: [{ $match: { type: "lead" } }, { $group: { _id: "$sid" } }, { $count: "n" }],
            ctas: [
              { $match: { type: "cta" } },
              {
                $group: {
                  _id: { kind: "$kind", label: "$label", section: "$section", path: "$path" },
                  n: { $sum: 1 },
                },
              },
              { $sort: { n: -1 } },
              { $limit: 25 },
            ],
            ctaByKind: [{ $match: { type: "cta" } }, { $group: { _id: "$kind", n: { $sum: 1 } } }],
            devices: [
              { $match: { type: "pageview", landing: true } },
              { $group: { _id: "$device", n: { $sum: 1 } } },
            ],
            countries: [
              { $match: { type: "pageview", landing: true } },
              { $group: { _id: { $ifNull: ["$country", "Unknown"] }, n: { $sum: 1 } } },
              { $sort: { n: -1 } },
              { $limit: 10 },
            ],
          },
        },
      ])
      .toArray(),
  ]);

  const rows = (key: string) => f?.[key] ?? [];
  const facetCount = (key: string) => (rows(key)[0] as { n?: number } | undefined)?.n ?? 0;

  // Gap-free daily series ending today in the admin's time zone.
  const daily = buildDailySeries(range, rows("daily") as { _id: string; n: number }[], timeZone);

  const ctaBySource = new Map(rows("sourceCtas").map((r) => [r._id as string, r.n as number]));
  const leadsBySource = new Map(rows("sourceLeads").map((r) => [r._id as string, r.n as number]));
  const sources = rows("sources").map((r) => {
    const id = r._id as { source: string; channel: string };
    return {
      source: id.source,
      channel: isChannel(id.channel) ? id.channel : "direct",
      sessions: r.sessions as number,
      visitors: r.visitors as number,
      ctaClicks: ctaBySource.get(id.source) ?? 0,
      leads: leadsBySource.get(id.source) ?? 0,
    };
  });

  const depthByPath = new Map(rows("pageDepth").map((r) => [r._id as string, r]));
  const pages = rows("pageViews").map((r) => {
    const path = r._id as string;
    const d = depthByPath.get(path);
    // Divide by all views: a view with no scroll event never got past the first screen.
    const views = r.n as number;
    return {
      path,
      views,
      avgEngagedMs: Math.round((d?.msAvg as number) ?? 0),
      avgScroll: views ? Math.min(100, Math.round(((d?.depthSum as number) ?? 0) / views)) : 0,
      reachedBottom: views ? Math.min(1, ((d?.bottom as number) ?? 0) / views) : 0,
    };
  });

  const sectionCounts = new Map(rows("sections").map((r) => [r._id as string, r.n as number]));
  const kindCounts = new Map(rows("ctaByKind").map((r) => [r._id as string, r.n as number]));
  const deviceCounts = new Map(rows("devices").map((r) => [r._id as string, r.n as number]));

  return {
    range,
    from: from.toISOString(),
    to: to.toISOString(),
    kpis,
    previous,
    daily,
    sources,
    pages,
    homeViews: facetCount("homeViews"),
    sections: HOME_SECTIONS.map((section: HomeSection) => ({
      section,
      views: sectionCounts.get(section) ?? 0,
    })),
    funnel: {
      sessions: facetCount("fSessions"),
      viewedContact: facetCount("fContact"),
      clickedCta: facetCount("fCta"),
      submittedLead: facetCount("fLead"),
    },
    ctas: rows("ctas").map((r) => {
      const id = r._id as { kind: CtaKind; label?: string; section?: string; path: string };
      return {
        kind: id.kind,
        label: id.label ?? "",
        section: id.section ?? "",
        path: id.path,
        clicks: r.n as number,
      };
    }),
    ctaByKind: CTA_KINDS.map((kind) => ({ kind, clicks: kindCounts.get(kind) ?? 0 }))
      .filter((k) => k.clicks > 0)
      .sort((a, b) => b.clicks - a.clicks),
    devices: DEVICES.map((device) => ({ device, sessions: deviceCounts.get(device) ?? 0 })),
    countries: rows("countries").map((r) => ({
      country: r._id as string,
      sessions: r.n as number,
    })),
  };
}

function dateKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function buildDailySeries(
  range: Range,
  rows: { _id: string; n: number }[],
  timeZone: string
): { date: string; count: number }[] {
  const days = range === "24h" ? 2 : range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const counts = new Map(rows.map((r) => [r._id, r.n]));
  const [y, m, d] = dateKey(new Date(), timeZone).split("-").map(Number);
  const todayUtc = Date.UTC(y, m - 1, d);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(todayUtc - (days - 1 - i) * DAY_MS).toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });
}

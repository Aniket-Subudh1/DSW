import { randomUUID } from "node:crypto";
import type { Collection, Document, Filter } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import type { Attribution } from "@/lib/analytics/types";
import {
  LEAD_STATUSES,
  LEAD_TYPES,
  type Lead,
  type LeadListResponse,
  type LeadNote,
  type LeadStats,
  type LeadStatus,
  type LeadType,
} from "./types";

/** Raw shape stored in the `submissions` collection. Older docs lack the CRM fields. */
export interface LeadDocument {
  id: string;
  type?: string;
  status?: LeadStatus;
  name: string;
  email: string;
  company: string;
  role: string;
  phone?: string;
  revenue?: string;
  stage?: string;
  linkedin?: string;
  message?: string;
  notes?: LeadNote[];
  submittedAt: string;
  updatedAt?: string;
  lastContactedAt?: string;
  attribution?: Attribution;
}

const COLLECTION = "submissions";
const DAY_MS = 24 * 60 * 60 * 1000;

let indexesReady: Promise<void> | null = null;

async function getCollection(): Promise<Collection<LeadDocument>> {
  const client = await getMongoClient();
  const collection = client.db().collection<LeadDocument>(COLLECTION);

  if (!indexesReady) {
    indexesReady = collection
      .createIndexes([
        { key: { id: 1 }, name: "id_1" },
        { key: { submittedAt: -1 }, name: "submittedAt_-1" },
        { key: { status: 1, submittedAt: -1 }, name: "status_1_submittedAt_-1" },
        { key: { type: 1, submittedAt: -1 }, name: "type_1_submittedAt_-1" },
      ])
      .then(() => undefined)
      .catch((err) => {
        // Index creation is an optimisation; never fail a request because of it.
        console.error("[leads] failed to ensure indexes:", err);
        indexesReady = null;
      });
  }
  await indexesReady;
  return collection;
}

function toLead(doc: LeadDocument): Lead {
  return {
    id: doc.id,
    type: doc.type === "startup" ? "startup" : "enterprise",
    status: doc.status && LEAD_STATUSES.includes(doc.status) ? doc.status : "new",
    name: doc.name,
    email: doc.email,
    company: doc.company,
    role: doc.role,
    ...(doc.phone && { phone: doc.phone }),
    ...(doc.revenue && { revenue: doc.revenue }),
    ...(doc.stage && { stage: doc.stage }),
    ...(doc.linkedin && { linkedin: doc.linkedin }),
    ...(doc.message && { message: doc.message }),
    notes: Array.isArray(doc.notes) ? doc.notes : [],
    submittedAt: doc.submittedAt,
    ...(doc.updatedAt && { updatedAt: doc.updatedAt }),
    ...(doc.lastContactedAt && { lastContactedAt: doc.lastContactedAt }),
    ...(doc.attribution && { attribution: doc.attribution }),
  };
}

const PROJECTION = { _id: 0 } as const;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Status filter that treats documents without a status as "new". */
function statusFilter(status: LeadStatus): Filter<LeadDocument> {
  if (status === "new") {
    return { $or: [{ status: "new" }, { status: { $exists: false } }] };
  }
  return { status };
}

/** Type filter that treats unknown/missing types as "enterprise" (the API default). */
function typeFilter(type: LeadType): Filter<LeadDocument> {
  if (type === "startup") return { type: "startup" };
  return { type: { $ne: "startup" } };
}

export interface LeadQuery {
  q?: string;
  status?: LeadStatus;
  type?: LeadType;
  revenue?: string;
  stage?: string;
  /** ISO timestamp, inclusive. */
  from?: string;
  /** ISO timestamp, exclusive. */
  to?: string;
  sort?: "newest" | "oldest";
  page: number;
  pageSize: number;
}

export function buildLeadFilter(query: Omit<LeadQuery, "page" | "pageSize" | "sort">) {
  const clauses: Filter<LeadDocument>[] = [];

  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), "i");
    clauses.push({
      $or: [{ name: re }, { email: re }, { company: re }, { role: re }, { message: re }],
    });
  }
  if (query.status) clauses.push(statusFilter(query.status));
  if (query.type) clauses.push(typeFilter(query.type));
  if (query.revenue) clauses.push({ revenue: query.revenue });
  if (query.stage) clauses.push({ stage: query.stage });
  if (query.from || query.to) {
    clauses.push({
      submittedAt: {
        ...(query.from && { $gte: query.from }),
        ...(query.to && { $lt: query.to }),
      },
    });
  }

  return clauses.length ? { $and: clauses } : {};
}

export async function listLeads(query: LeadQuery): Promise<LeadListResponse> {
  const collection = await getCollection();
  const filter = buildLeadFilter(query);
  const direction = query.sort === "oldest" ? 1 : -1;

  const [docs, total] = await Promise.all([
    collection
      .find(filter, { projection: PROJECTION })
      .sort({ submittedAt: direction, id: direction })
      .skip((query.page - 1) * query.pageSize)
      .limit(query.pageSize)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    leads: docs.map(toLead),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

/** Streams every lead matching the filter, newest first (used by CSV export). */
export async function findAllLeads(
  query: Omit<LeadQuery, "page" | "pageSize" | "sort">
): Promise<Lead[]> {
  const collection = await getCollection();
  const docs = await collection
    .find(buildLeadFilter(query), { projection: PROJECTION })
    .sort({ submittedAt: -1, id: -1 })
    .toArray();
  return docs.map(toLead);
}

export async function getLead(id: string): Promise<Lead | null> {
  const collection = await getCollection();
  const doc = await collection.findOne({ id }, { projection: PROJECTION });
  return doc ? toLead(doc) : null;
}

export interface LeadUpdate {
  status?: LeadStatus;
  addNote?: string;
  removeNoteId?: string;
}

export async function updateLead(
  id: string,
  update: LeadUpdate,
  author: string
): Promise<Lead | null> {
  const collection = await getCollection();
  const now = new Date().toISOString();

  const $set: Partial<LeadDocument> = { updatedAt: now };
  if (update.status) {
    $set.status = update.status;
    if (update.status === "contacted") $set.lastContactedAt = now;
  }

  const operations: Document = { $set };
  if (update.addNote) {
    const note: LeadNote = { id: randomUUID(), text: update.addNote, createdAt: now, author };
    operations.$push = { notes: note };
  }
  if (update.removeNoteId) {
    operations.$pull = { notes: { id: update.removeNoteId } };
  }

  const result = await collection.findOneAndUpdate({ id }, operations, {
    returnDocument: "after",
    projection: PROJECTION,
  });
  return result ? toLead(result) : null;
}

export async function deleteLead(id: string): Promise<boolean> {
  const collection = await getCollection();
  const result = await collection.deleteOne({ id });
  return result.deletedCount === 1;
}

/** Deletes several leads at once. Returns how many were actually removed. */
export async function deleteLeads(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const collection = await getCollection();
  const result = await collection.deleteMany({ id: { $in: ids } });
  return result.deletedCount;
}

/** Formats a timestamp as YYYY-MM-DD in the given IANA time zone. */
function dateKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export async function getLeadStats(timeZone: string): Promise<LeadStats> {
  const collection = await getCollection();
  const now = Date.now();
  const weekAgo = new Date(now - 7 * DAY_MS).toISOString();
  const twoWeeksAgo = new Date(now - 14 * DAY_MS).toISOString();
  const dailyWindowStart = new Date(now - 31 * DAY_MS).toISOString();

  const [facets] = await collection
    .aggregate<{
      total: { n: number }[];
      thisWeek: { n: number }[];
      lastWeek: { n: number }[];
      byStatus: { _id: string; n: number }[];
      byType: { _id: string; n: number }[];
      daily: { _id: string | null; n: number }[];
    }>([
      {
        $facet: {
          total: [{ $count: "n" }],
          thisWeek: [{ $match: { submittedAt: { $gte: weekAgo } } }, { $count: "n" }],
          lastWeek: [
            { $match: { submittedAt: { $gte: twoWeeksAgo, $lt: weekAgo } } },
            { $count: "n" },
          ],
          byStatus: [{ $group: { _id: { $ifNull: ["$status", "new"] }, n: { $sum: 1 } } }],
          byType: [
            {
              $group: {
                _id: { $cond: [{ $eq: ["$type", "startup"] }, "startup", "enterprise"] },
                n: { $sum: 1 },
              },
            },
          ],
          daily: [
            { $match: { submittedAt: { $gte: dailyWindowStart } } },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: "%Y-%m-%d",
                    timezone: timeZone,
                    date: {
                      $dateFromString: { dateString: "$submittedAt", onError: null, onNull: null },
                    },
                  },
                },
                n: { $sum: 1 },
              },
            },
          ],
        },
      },
    ])
    .toArray();

  const byStatus = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<
    LeadStatus,
    number
  >;
  for (const row of facets?.byStatus ?? []) {
    const key = (LEAD_STATUSES as readonly string[]).includes(row._id)
      ? (row._id as LeadStatus)
      : "new";
    byStatus[key] += row.n;
  }

  const byType = Object.fromEntries(LEAD_TYPES.map((t) => [t, 0])) as Record<LeadType, number>;
  for (const row of facets?.byType ?? []) {
    byType[row._id === "startup" ? "startup" : "enterprise"] += row.n;
  }

  // Build a gap-free 30-day series ending today (in the admin's time zone).
  const counts = new Map<string, number>();
  for (const row of facets?.daily ?? []) if (row._id) counts.set(row._id, row.n);
  const [y, m, d] = dateKey(new Date(now), timeZone).split("-").map(Number);
  const todayUtc = Date.UTC(y, m - 1, d);
  const daily = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(todayUtc - (29 - i) * DAY_MS).toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });

  const recentDocs = await collection
    .find({}, { projection: PROJECTION })
    .sort({ submittedAt: -1, id: -1 })
    .limit(5)
    .toArray();

  return {
    total: facets?.total[0]?.n ?? 0,
    thisWeek: facets?.thisWeek[0]?.n ?? 0,
    lastWeek: facets?.lastWeek[0]?.n ?? 0,
    byStatus,
    byType,
    daily,
    recent: recentDocs.map(toLead),
  };
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

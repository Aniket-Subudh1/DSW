import { randomUUID } from "node:crypto";
import type { Collection, Document, Filter } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import type { LeadNote } from "@/lib/leads/types";
import { APPLICATIONS_COLLECTION } from "./jobs-repository";
import { deleteResumes } from "./resumes";
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationListResponse,
  type ApplicationStatus,
  type HiringStats,
} from "./types";

type ApplicationDocument = Application;

const DAY_MS = 24 * 60 * 60 * 1000;
const PROJECTION = { _id: 0 } as const;

let indexesReady: Promise<void> | null = null;

async function getCollection(): Promise<Collection<ApplicationDocument>> {
  const client = await getMongoClient();
  const collection = client.db().collection<ApplicationDocument>(APPLICATIONS_COLLECTION);

  if (!indexesReady) {
    indexesReady = collection
      .createIndexes([
        { key: { id: 1 }, name: "id_1", unique: true },
        { key: { submittedAt: -1 }, name: "submittedAt_-1" },
        { key: { jobId: 1, submittedAt: -1 }, name: "jobId_1_submittedAt_-1" },
        { key: { status: 1, submittedAt: -1 }, name: "status_1_submittedAt_-1" },
      ])
      .then(() => undefined)
      .catch((err) => {
        console.error("[applications] failed to ensure indexes:", err);
        indexesReady = null;
      });
  }
  await indexesReady;
  return collection;
}

function toApplication(doc: ApplicationDocument): Application {
  return {
    id: doc.id,
    jobId: doc.jobId,
    jobTitle: doc.jobTitle,
    status: APPLICATION_STATUSES.includes(doc.status) ? doc.status : "new",
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    ...(doc.location && { location: doc.location }),
    ...(doc.linkedin && { linkedin: doc.linkedin }),
    ...(doc.portfolio && { portfolio: doc.portfolio }),
    ...(typeof doc.experienceYears === "number" && { experienceYears: doc.experienceYears }),
    ...(doc.coverNote && { coverNote: doc.coverNote }),
    resume: doc.resume,
    notes: Array.isArray(doc.notes) ? doc.notes : [],
    submittedAt: doc.submittedAt,
    ...(doc.updatedAt && { updatedAt: doc.updatedAt }),
    ...(doc.attribution && { attribution: doc.attribution }),
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface ApplicationQuery {
  q?: string;
  status?: ApplicationStatus;
  jobId?: string;
  /** ISO timestamp, inclusive. */
  from?: string;
  /** ISO timestamp, exclusive. */
  to?: string;
  sort?: "newest" | "oldest";
  page: number;
  pageSize: number;
}

export type ApplicationFilterQuery = Omit<ApplicationQuery, "page" | "pageSize" | "sort">;

export function buildApplicationFilter(query: ApplicationFilterQuery): Filter<ApplicationDocument> {
  const clauses: Filter<ApplicationDocument>[] = [];
  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), "i");
    clauses.push({
      $or: [{ name: re }, { email: re }, { phone: re }, { location: re }, { jobTitle: re }],
    });
  }
  if (query.status) clauses.push({ status: query.status });
  if (query.jobId) clauses.push({ jobId: query.jobId });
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

export async function listApplications(query: ApplicationQuery): Promise<ApplicationListResponse> {
  const collection = await getCollection();
  const filter = buildApplicationFilter(query);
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
    applications: docs.map(toApplication),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function findAllApplications(query: ApplicationFilterQuery): Promise<Application[]> {
  const collection = await getCollection();
  const docs = await collection
    .find(buildApplicationFilter(query), { projection: PROJECTION })
    .sort({ submittedAt: -1, id: -1 })
    .toArray();
  return docs.map(toApplication);
}

export async function getApplication(id: string): Promise<Application | null> {
  const collection = await getCollection();
  const doc = await collection.findOne({ id }, { projection: PROJECTION });
  return doc ? toApplication(doc) : null;
}

export async function insertApplication(application: Application): Promise<void> {
  const collection = await getCollection();
  await collection.insertOne({ ...application });
}

export async function hasRecentApplication(jobId: string, email: string): Promise<boolean> {
  const collection = await getCollection();
  const since = new Date(Date.now() - DAY_MS).toISOString();
  const n = await collection.countDocuments(
    { jobId, email, submittedAt: { $gte: since } },
    { limit: 1 }
  );
  return n > 0;
}

export interface ApplicationUpdate {
  status?: ApplicationStatus;
  addNote?: string;
  removeNoteId?: string;
}

export async function updateApplication(
  id: string,
  update: ApplicationUpdate,
  author: string
): Promise<Application | null> {
  const collection = await getCollection();
  const now = new Date().toISOString();

  const $set: Partial<ApplicationDocument> = { updatedAt: now };
  if (update.status) $set.status = update.status;

  const operations: Document = { $set };
  if (update.addNote) {
    const note: LeadNote = { id: randomUUID(), text: update.addNote, createdAt: now, author };
    operations.$push = { notes: note };
  }
  if (update.removeNoteId) operations.$pull = { notes: { id: update.removeNoteId } };

  const result = await collection.findOneAndUpdate({ id }, operations, {
    returnDocument: "after",
    projection: PROJECTION,
  });
  return result ? toApplication(result) : null;
}

/** Deletes applications and their resume files. Returns how many were removed. */
export async function deleteApplications(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const collection = await getCollection();
  const docs = await collection
    .find({ id: { $in: ids } }, { projection: { _id: 0, "resume.key": 1 } })
    .toArray();
  const result = await collection.deleteMany({ id: { $in: ids } });
  await deleteResumes(docs.map((d) => d.resume?.key).filter(Boolean));
  return result.deletedCount;
}

export async function getApplicationStats(): Promise<Omit<HiringStats, "openJobs">> {
  const collection = await getCollection();
  const weekAgo = new Date(Date.now() - 7 * DAY_MS).toISOString();
  const [totalApplications, applicationsThisWeek, newApplications] = await Promise.all([
    collection.countDocuments({}),
    collection.countDocuments({ submittedAt: { $gte: weekAgo } }),
    collection.countDocuments({ status: "new" }),
  ]);
  return { totalApplications, applicationsThisWeek, newApplications };
}

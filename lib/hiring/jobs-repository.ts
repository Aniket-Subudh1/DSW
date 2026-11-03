import { randomUUID } from "node:crypto";
import { MongoServerError, type Collection } from "mongodb";
import getMongoClient from "@/lib/mongodb";
import {
  JOB_STATUSES,
  slugify,
  type Job,
  type JobInput,
  type JobStatus,
  type JobWithCounts,
  type PublicJob,
} from "./types";

export const JOBS_COLLECTION = "jobs";
export const APPLICATIONS_COLLECTION = "applications";

type JobDocument = Job;

let indexesReady: Promise<void> | null = null;

async function getCollection(): Promise<Collection<JobDocument>> {
  const client = await getMongoClient();
  const collection = client.db().collection<JobDocument>(JOBS_COLLECTION);

  if (!indexesReady) {
    indexesReady = collection
      .createIndexes([
        { key: { id: 1 }, name: "id_1", unique: true },
        { key: { slug: 1 }, name: "slug_1", unique: true },
        { key: { status: 1, createdAt: -1 }, name: "status_1_createdAt_-1" },
      ])
      .then(() => undefined)
      .catch((err) => {
        console.error("[jobs] failed to ensure indexes:", err);
        indexesReady = null;
      });
  }
  await indexesReady;
  return collection;
}

const PROJECTION = { _id: 0 } as const;

function toJob(doc: JobDocument): Job {
  return {
    id: doc.id,
    slug: doc.slug,
    status: JOB_STATUSES.includes(doc.status) ? doc.status : "draft",
    title: doc.title,
    department: doc.department ?? "",
    location: doc.location ?? "",
    workMode: doc.workMode,
    employmentType: doc.employmentType,
    experience: doc.experience ?? "",
    salary: doc.salary ?? "",
    summary: doc.summary ?? "",
    responsibilities: doc.responsibilities ?? [],
    requirements: doc.requirements ?? [],
    niceToHave: doc.niceToHave ?? [],
    perks: doc.perks ?? [],
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    ...(doc.publishedAt && { publishedAt: doc.publishedAt }),
  };
}

function toPublicJob(job: Job): PublicJob {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { status, createdAt, updatedAt, ...rest } = job;
  return rest;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Finds a free slug: `base`, then `base-2`, `base-3`, … */
async function uniqueSlug(
  collection: Collection<JobDocument>,
  base: string,
  excludeId?: string
): Promise<string> {
  const taken = new Set(
    (
      await collection
        .find(
          {
            slug: { $regex: `^${escapeRegex(base)}(-\\d+)?$` },
            ...(excludeId && { id: { $ne: excludeId } }),
          },
          { projection: { slug: 1, _id: 0 } }
        )
        .toArray()
    ).map((d) => d.slug)
  );
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

function isDuplicateKey(err: unknown): boolean {
  return err instanceof MongoServerError && err.code === 11000;
}

/* ── Public ───────────────────────────────────────────────────────────── */

export async function listOpenJobs(): Promise<PublicJob[]> {
  const collection = await getCollection();
  const docs = await collection
    .find({ status: "open" }, { projection: PROJECTION })
    .sort({ publishedAt: -1, createdAt: -1 })
    .toArray();
  return docs.map((d) => toPublicJob(toJob(d)));
}

export async function getOpenJobBySlug(slug: string): Promise<PublicJob | null> {
  const collection = await getCollection();
  const doc = await collection.findOne({ slug, status: "open" }, { projection: PROJECTION });
  return doc ? toPublicJob(toJob(doc)) : null;
}

export async function getOpenJobById(id: string): Promise<Job | null> {
  const collection = await getCollection();
  const doc = await collection.findOne({ id, status: "open" }, { projection: PROJECTION });
  return doc ? toJob(doc) : null;
}

/* ── Admin ────────────────────────────────────────────────────────────── */

export async function listJobs(): Promise<JobWithCounts[]> {
  const collection = await getCollection();
  const client = await getMongoClient();

  const [docs, counts] = await Promise.all([
    collection.find({}, { projection: PROJECTION }).sort({ createdAt: -1 }).toArray(),
    client
      .db()
      .collection(APPLICATIONS_COLLECTION)
      .aggregate<{ _id: string; total: number; fresh: number }>([
        {
          $group: {
            _id: "$jobId",
            total: { $sum: 1 },
            fresh: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
          },
        },
      ])
      .toArray(),
  ]);

  const byJob = new Map(counts.map((c) => [c._id, c]));
  // Open roles first, then drafts, then closed; newest first within each group.
  const order: Record<JobStatus, number> = { open: 0, draft: 1, closed: 2 };
  return docs
    .map((doc) => {
      const job = toJob(doc);
      const c = byJob.get(job.id);
      return { ...job, applicationCount: c?.total ?? 0, newApplicationCount: c?.fresh ?? 0 };
    })
    .sort((a, b) => order[a.status] - order[b.status]);
}

export async function getJob(id: string): Promise<Job | null> {
  const collection = await getCollection();
  const doc = await collection.findOne({ id }, { projection: PROJECTION });
  return doc ? toJob(doc) : null;
}

export async function createJob(input: JobInput, status: JobStatus): Promise<Job> {
  const collection = await getCollection();
  const now = new Date().toISOString();

  // Retry on a slug race (two jobs with the same title created at once).
  for (let attempt = 0; attempt < 3; attempt++) {
    const job: JobDocument = {
      id: randomUUID(),
      slug: await uniqueSlug(collection, slugify(input.title)),
      status,
      ...input,
      createdAt: now,
      updatedAt: now,
      ...(status === "open" && { publishedAt: now }),
    };
    try {
      await collection.insertOne({ ...job });
      return toJob(job);
    } catch (err) {
      if (!isDuplicateKey(err) || attempt === 2) throw err;
    }
  }
  throw new Error("Unreachable");
}

export interface JobUpdate {
  input?: JobInput;
  status?: JobStatus;
}

export async function updateJob(id: string, update: JobUpdate): Promise<Job | null> {
  const collection = await getCollection();
  const existing = await collection.findOne({ id }, { projection: PROJECTION });
  if (!existing) return null;

  const now = new Date().toISOString();
  const $set: Partial<JobDocument> = { updatedAt: now };

  if (update.input) {
    Object.assign($set, update.input);
    // Keep URLs stable once a job has been public; drafts follow their title.
    if (!existing.publishedAt && update.input.title !== existing.title) {
      $set.slug = await uniqueSlug(collection, slugify(update.input.title), id);
    }
  }
  if (update.status) {
    $set.status = update.status;
    if (update.status === "open" && !existing.publishedAt) $set.publishedAt = now;
  }

  const result = await collection.findOneAndUpdate(
    { id },
    { $set },
    { returnDocument: "after", projection: PROJECTION }
  );
  return result ? toJob(result) : null;
}

export type DeleteJobResult = "deleted" | "not-found" | "has-applications";

/** Deletes a job only if nobody has applied — otherwise the admin should close it instead. */
export async function deleteJob(id: string): Promise<DeleteJobResult> {
  const collection = await getCollection();
  const client = await getMongoClient();
  const applications = await client
    .db()
    .collection(APPLICATIONS_COLLECTION)
    .countDocuments({ jobId: id }, { limit: 1 });
  if (applications > 0) return "has-applications";

  const result = await collection.deleteOne({ id });
  return result.deletedCount === 1 ? "deleted" : "not-found";
}

export async function countOpenJobs(): Promise<number> {
  const collection = await getCollection();
  return collection.countDocuments({ status: "open" });
}

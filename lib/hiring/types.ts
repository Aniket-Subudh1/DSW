/**
 * Hiring types and pure helpers shared by the public site, the admin API and
 * the admin UI. Must stay free of server-only imports.
 */
import type { Attribution } from "@/lib/analytics/types";
import type { LeadNote } from "@/lib/leads/types";

export type { LeadNote as ApplicationNote };

/* ── Jobs ─────────────────────────────────────────────────────────────── */

export const JOB_STATUSES = ["draft", "open", "closed"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
};

export const WORK_MODES = ["remote", "onsite", "hybrid"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  remote: "Remote",
  onsite: "On-site",
  hybrid: "Hybrid",
};

export const EMPLOYMENT_TYPES = ["full-time", "part-time", "internship", "contract"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  internship: "Internship",
  contract: "Contract",
};

/** The editable bullet-list sections of a job description. */
export const JOB_LIST_FIELDS = ["responsibilities", "requirements", "niceToHave", "perks"] as const;
export type JobListField = (typeof JOB_LIST_FIELDS)[number];

export const JOB_LIST_LABELS: Record<JobListField, string> = {
  responsibilities: "What you'll do",
  requirements: "What we're looking for",
  niceToHave: "Nice to have",
  perks: "What you get",
};

/** Fields an admin can edit on a job. */
export interface JobInput {
  title: string;
  department: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experience: string;
  salary: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  perks: string[];
}

/** A job as returned by the API (Mongo `_id` stripped). */
export interface Job extends JobInput {
  id: string;
  slug: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

/** Admin list row: a job plus how many applications it has. */
export interface JobWithCounts extends Job {
  applicationCount: number;
  newApplicationCount: number;
}

/** Public subset — what the careers page needs. */
export type PublicJob = Omit<Job, "status" | "createdAt" | "updatedAt">;

export const JOB_LIMITS = {
  title: 120,
  department: 60,
  location: 80,
  experience: 40,
  salary: 80,
  summary: 3000,
  listItem: 400,
  listItems: 20,
} as const;

export const JOB_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const JOB_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function emptyJobInput(): JobInput {
  return {
    title: "",
    department: "",
    location: "",
    workMode: "remote",
    employmentType: "full-time",
    experience: "",
    salary: "",
    summary: "",
    responsibilities: [],
    requirements: [],
    niceToHave: [],
    perks: [],
  };
}

/* ── Applications ─────────────────────────────────────────────────────── */

export const APPLICATION_STATUSES = [
  "new",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  new: "New",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
};

export interface ResumeInfo {
  /** Object key in the private S3 bucket (never a public URL). */
  key: string;
  filename: string;
  contentType: string;
  size: number;
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  status: ApplicationStatus;
  name: string;
  email: string;
  phone: string;
  location?: string;
  linkedin?: string;
  portfolio?: string;
  experienceYears?: number;
  coverNote?: string;
  resume: ResumeInfo;
  notes: LeadNote[];
  submittedAt: string;
  updatedAt?: string;
  /** Where the candidate came from (absent for Do-Not-Track visitors). */
  attribution?: Attribution;
}

export interface ApplicationListResponse {
  applications: Application[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface HiringStats {
  openJobs: number;
  totalApplications: number;
  applicationsThisWeek: number;
  newApplications: number;
}

export const APPLICATION_LIMITS = {
  name: 100,
  email: 200,
  phone: 30,
  location: 100,
  url: 300,
  coverNote: 3000,
  maxExperienceYears: 60,
} as const;

/** 4 MB — stays under Vercel's 4.5 MB request body limit. */
export const RESUME_MAX_BYTES = 4 * 1024 * 1024;
export const RESUME_ACCEPT = ".pdf,.doc,.docx";
export const RESUME_EXTENSIONS = ["pdf", "doc", "docx"] as const;

/** Same id format as leads: `<epoch ms>-<random>`. */
export const APPLICATION_ID_PATTERN = /^\d{10,16}-[a-z0-9]{1,12}$/;

/* ── Helpers ──────────────────────────────────────────────────────────── */

export function isJobStatus(value: unknown): value is JobStatus {
  return typeof value === "string" && (JOB_STATUSES as readonly string[]).includes(value);
}

export function isWorkMode(value: unknown): value is WorkMode {
  return typeof value === "string" && (WORK_MODES as readonly string[]).includes(value);
}

export function isEmploymentType(value: unknown): value is EmploymentType {
  return typeof value === "string" && (EMPLOYMENT_TYPES as readonly string[]).includes(value);
}

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === "string" && (APPLICATION_STATUSES as readonly string[]).includes(value);
}

/** URL-safe slug from a job title, e.g. "Senior React Dev (Remote)" → "senior-react-dev-remote". */
export function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "job";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

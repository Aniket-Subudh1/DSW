import { toCsv, type CsvColumn } from "@/lib/csv";
import type { ApplicationQuery } from "./applications-repository";
import {
  APPLICATION_ID_PATTERN,
  isApplicationStatus,
  JOB_ID_PATTERN,
  type Application,
} from "./types";

export { APPLICATION_ID_PATTERN };

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
export const BULK_DELETE_MAX = 100;
const MAX_SEARCH_LENGTH = 100;

function parseIsoDate(value: string | null): string | undefined {
  if (!value) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

function parsePositiveInt(value: string | null, fallback: number, max: number): number {
  const n = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
}

/** Parses and whitelists application list filters. Unknown values are dropped. */
export function parseApplicationQuery(params: URLSearchParams): ApplicationQuery {
  const status = params.get("status");
  const jobId = params.get("jobId");
  return {
    q: params.get("q")?.trim().slice(0, MAX_SEARCH_LENGTH) || undefined,
    status: isApplicationStatus(status) ? status : undefined,
    jobId: jobId && JOB_ID_PATTERN.test(jobId) ? jobId : undefined,
    from: parseIsoDate(params.get("from")),
    to: parseIsoDate(params.get("to")),
    sort: params.get("sort") === "oldest" ? "oldest" : "newest",
    page: parsePositiveInt(params.get("page"), 1, 100_000),
    pageSize: parsePositiveInt(params.get("pageSize"), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  };
}

const CSV_COLUMNS: CsvColumn<Application>[] = [
  { header: "ID", value: (a) => a.id },
  { header: "Submitted At", value: (a) => a.submittedAt },
  { header: "Job", value: (a) => a.jobTitle },
  { header: "Status", value: (a) => a.status },
  { header: "Name", value: (a) => a.name },
  { header: "Email", value: (a) => a.email },
  { header: "Phone", value: (a) => a.phone },
  { header: "Location", value: (a) => a.location ?? "" },
  { header: "Experience (yrs)", value: (a) => a.experienceYears?.toString() ?? "" },
  { header: "LinkedIn", value: (a) => a.linkedin ?? "" },
  { header: "Portfolio", value: (a) => a.portfolio ?? "" },
  { header: "Cover Note", value: (a) => a.coverNote ?? "" },
  { header: "Resume File", value: (a) => a.resume.filename },
  { header: "Notes", value: (a) => a.notes.map((n) => `[${n.createdAt}] ${n.text}`).join("\n") },
];

export function applicationsToCsv(applications: Application[]): string {
  return toCsv(CSV_COLUMNS, applications);
}

/**
 * Input validation for jobs and applications. Pure functions (no DB access),
 * so they're easy to unit test.
 */
import { safeHttpUrl } from "@/lib/leads/types";
import {
  APPLICATION_LIMITS,
  isEmploymentType,
  isWorkMode,
  JOB_LIMITS,
  JOB_LIST_FIELDS,
  RESUME_MAX_BYTES,
  type JobInput,
} from "./types";

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trims, strips control characters (keeping newlines when allowed) and caps the length. */
export function cleanText(value: unknown, max: number, multiline = false): string {
  if (typeof value !== "string") return "";
  const stripped = multiline
    ? value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    : value.replace(/[\u0000-\u001F\u007F]/g, " ");
  return stripped.trim().slice(0, max);
}

function cleanList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanText(item, JOB_LIMITS.listItem))
    .filter(Boolean)
    .slice(0, JOB_LIMITS.listItems);
}

/**
 * Validates a job create/update body. Unknown keys are ignored.
 * A job needs a title, location and summary; everything else is optional.
 */
export function parseJobInput(body: Record<string, unknown>): ValidationResult<JobInput> {
  const value: JobInput = {
    title: cleanText(body.title, JOB_LIMITS.title),
    department: cleanText(body.department, JOB_LIMITS.department),
    location: cleanText(body.location, JOB_LIMITS.location),
    workMode: isWorkMode(body.workMode) ? body.workMode : "remote",
    employmentType: isEmploymentType(body.employmentType) ? body.employmentType : "full-time",
    experience: cleanText(body.experience, JOB_LIMITS.experience),
    salary: cleanText(body.salary, JOB_LIMITS.salary),
    summary: cleanText(body.summary, JOB_LIMITS.summary, true),
    responsibilities: [],
    requirements: [],
    niceToHave: [],
    perks: [],
  };
  for (const field of JOB_LIST_FIELDS) value[field] = cleanList(body[field]);

  if (!value.title) return { ok: false, error: "Job title is required." };
  if (!value.location) return { ok: false, error: "Location is required." };
  if (!value.summary) return { ok: false, error: "A short summary is required." };
  return { ok: true, value };
}

export interface ApplicationFields {
  name: string;
  email: string;
  phone: string;
  location?: string;
  linkedin?: string;
  portfolio?: string;
  experienceYears?: number;
  coverNote?: string;
}

/** Validates the text fields of a public application form submission. */
export function parseApplicationFields(
  get: (key: string) => unknown
): ValidationResult<ApplicationFields> {
  const L = APPLICATION_LIMITS;
  const name = cleanText(get("name"), L.name);
  const email = cleanText(get("email"), L.email).toLowerCase();
  const phone = cleanText(get("phone"), L.phone);
  const location = cleanText(get("location"), L.location);
  const linkedinRaw = cleanText(get("linkedin"), L.url);
  const portfolioRaw = cleanText(get("portfolio"), L.url);
  const experienceRaw = cleanText(get("experienceYears"), 4);
  const coverNote = cleanText(get("coverNote"), L.coverNote, true);

  if (!name) return { ok: false, error: "Please enter your full name." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  const phoneDigits = phone.replace(/\D/g, "");
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    return { ok: false, error: "Please enter a valid phone number." };
  }

  const linkedin = linkedinRaw ? safeHttpUrl(linkedinRaw) : null;
  if (linkedinRaw && !linkedin) return { ok: false, error: "LinkedIn URL looks invalid." };
  const portfolio = portfolioRaw ? safeHttpUrl(portfolioRaw) : null;
  if (portfolioRaw && !portfolio) return { ok: false, error: "Portfolio URL looks invalid." };

  let experienceYears: number | undefined;
  if (experienceRaw) {
    const n = Number(experienceRaw);
    if (!Number.isFinite(n) || n < 0 || n > L.maxExperienceYears) {
      return { ok: false, error: "Years of experience must be a number between 0 and 60." };
    }
    experienceYears = Math.round(n * 10) / 10;
  }

  return {
    ok: true,
    value: {
      name,
      email,
      phone,
      ...(location && { location }),
      ...(linkedin && { linkedin }),
      ...(portfolio && { portfolio }),
      ...(experienceYears !== undefined && { experienceYears }),
      ...(coverNote && { coverNote }),
    },
  };
}

const RESUME_TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((b, i) => bytes[i] === b);
}

/** Detects the real file type from its first bytes; never trusts the browser's MIME type. */
export function sniffResumeType(bytes: Uint8Array): keyof typeof RESUME_TYPES | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return "docx"; // ZIP (OOXML)
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return "doc"; // OLE2
  return null;
}

/** Keeps only safe filename characters and forces the extension to match the real type. */
export function safeResumeFilename(original: string, ext: string): string {
  const base = original
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_.-]+|[_.-]+$/g, "")
    .slice(0, 80);
  return `${base || "resume"}.${ext}`;
}

export interface ValidResume {
  filename: string;
  contentType: string;
  size: number;
}

/** Validates an uploaded resume by size, extension and magic bytes. */
export function validateResume(
  bytes: Uint8Array,
  originalName: string
): ValidationResult<ValidResume> {
  if (bytes.byteLength === 0) return { ok: false, error: "Please attach your resume." };
  if (bytes.byteLength > RESUME_MAX_BYTES) {
    return { ok: false, error: "Resume must be 4 MB or smaller." };
  }

  const ext = originalName.split(".").pop()?.toLowerCase() ?? "";
  const sniffed = sniffResumeType(bytes);
  // .doc and .docx are both accepted for either Word signature, since people rename them.
  const extOk =
    sniffed === "pdf" ? ext === "pdf" : sniffed !== null && (ext === "doc" || ext === "docx");
  if (!sniffed || !extOk) {
    return { ok: false, error: "Resume must be a PDF or Word document (.pdf, .doc, .docx)." };
  }

  return {
    ok: true,
    value: {
      filename: safeResumeFilename(originalName, sniffed),
      contentType: RESUME_TYPES[sniffed],
      size: bytes.byteLength,
    },
  };
}

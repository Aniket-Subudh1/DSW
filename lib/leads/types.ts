import type { Attribution } from "@/lib/analytics/types";

/**
 * Lead types and pure helpers shared by the admin API and the admin UI.
 * Must stay free of server-only imports so client components can use it.
 */

export const LEAD_STATUSES = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_TYPES = ["enterprise", "startup"] as const;
export type LeadType = (typeof LEAD_TYPES)[number];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
};

export const TYPE_LABELS: Record<LeadType, string> = {
  enterprise: "Enterprise",
  startup: "Startup",
};

export const REVENUE_OPTIONS = [
  "Pre-revenue",
  "$1K - $10K / mo",
  "$10K - $50K / mo",
  "$50K - $200K / mo",
  "$200K+ / mo",
] as const;

export const STAGE_OPTIONS = [
  "Idea / Pre-seed",
  "MVP / Seed",
  "Series A",
  "Series B+",
  "Bootstrapped",
] as const;

export interface LeadNote {
  id: string;
  text: string;
  createdAt: string;
  author: string;
}

/** A lead as returned by the admin API (normalised, Mongo `_id` stripped). */
export interface Lead {
  id: string;
  type: LeadType;
  status: LeadStatus;
  name: string;
  email: string;
  company: string;
  role: string;
  phone?: string;
  revenue?: string;
  stage?: string;
  linkedin?: string;
  message?: string;
  notes: LeadNote[];
  submittedAt: string;
  updatedAt?: string;
  lastContactedAt?: string;
  /** Where the visitor came from (absent for older leads or Do-Not-Track visitors). */
  attribution?: Attribution;
}

export interface LeadListResponse {
  leads: Lead[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface LeadStats {
  total: number;
  thisWeek: number;
  lastWeek: number;
  byStatus: Record<LeadStatus, number>;
  byType: Record<LeadType, number>;
  /** Daily counts for the last 30 days, oldest first. Dates are YYYY-MM-DD (UTC). */
  daily: { date: string; count: number }[];
  recent: Lead[];
}

export const NOTE_MAX_LENGTH = 2000;
export const BULK_DELETE_MAX = 100;
export const LEAD_ID_PATTERN = /^\d{10,16}-[a-z0-9]{1,12}$/;

export function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && (LEAD_STATUSES as readonly string[]).includes(value);
}

export function isLeadType(value: unknown): value is LeadType {
  return typeof value === "string" && (LEAD_TYPES as readonly string[]).includes(value);
}

/** Returns the URL only if it is a valid http(s) URL; blocks `javascript:` and similar. */
export function safeHttpUrl(value: string | undefined): string | null {
  if (!value) return null;
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Digits-only phone for tel:/WhatsApp links, keeping a leading "+" for tel:. */
export function normalisePhone(phone: string | undefined): { tel: string; wa: string } | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  const hasPlus = phone.trim().startsWith("+");
  return { tel: `${hasPlus ? "+" : ""}${digits}`, wa: digits };
}

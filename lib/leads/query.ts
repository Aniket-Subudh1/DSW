import type { LeadQuery } from "./repository";
import { isLeadStatus, isLeadType, type Lead, REVENUE_OPTIONS, STAGE_OPTIONS } from "./types";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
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

/** Parses and whitelists lead list filters from a query string. Unknown values are dropped. */
export function parseLeadQuery(params: URLSearchParams): LeadQuery {
  const q = params.get("q")?.trim().slice(0, MAX_SEARCH_LENGTH) || undefined;
  const status = params.get("status");
  const type = params.get("type");
  const revenue = params.get("revenue");
  const stage = params.get("stage");

  return {
    q,
    status: isLeadStatus(status) ? status : undefined,
    type: isLeadType(type) ? type : undefined,
    revenue:
      revenue && (REVENUE_OPTIONS as readonly string[]).includes(revenue) ? revenue : undefined,
    stage: stage && (STAGE_OPTIONS as readonly string[]).includes(stage) ? stage : undefined,
    from: parseIsoDate(params.get("from")),
    to: parseIsoDate(params.get("to")),
    sort: params.get("sort") === "oldest" ? "oldest" : "newest",
    page: parsePositiveInt(params.get("page"), 1, 100_000),
    pageSize: parsePositiveInt(params.get("pageSize"), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  };
}

const CSV_COLUMNS: { header: string; value: (lead: Lead) => string }[] = [
  { header: "ID", value: (l) => l.id },
  { header: "Submitted At", value: (l) => l.submittedAt },
  { header: "Type", value: (l) => l.type },
  { header: "Status", value: (l) => l.status },
  { header: "Name", value: (l) => l.name },
  { header: "Email", value: (l) => l.email },
  { header: "Phone", value: (l) => l.phone ?? "" },
  { header: "Company", value: (l) => l.company },
  { header: "Role", value: (l) => l.role },
  { header: "Revenue", value: (l) => l.revenue ?? "" },
  { header: "Stage", value: (l) => l.stage ?? "" },
  { header: "LinkedIn", value: (l) => l.linkedin ?? "" },
  { header: "Message", value: (l) => l.message ?? "" },
  { header: "Last Contacted", value: (l) => l.lastContactedAt ?? "" },
  { header: "Notes", value: (l) => l.notes.map((n) => `[${n.createdAt}] ${n.text}`).join("\n") },
];

/**
 * Escapes a CSV cell. Values starting with formula characters are prefixed with
 * a single quote so spreadsheet apps don't execute them (CSV injection).
 */
export function csvCell(raw: string): string {
  const value = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function leadsToCsv(leads: Lead[]): string {
  const lines = [CSV_COLUMNS.map((c) => csvCell(c.header)).join(",")];
  for (const lead of leads) {
    lines.push(CSV_COLUMNS.map((c) => csvCell(c.value(lead))).join(","));
  }
  // BOM so Excel detects UTF-8 correctly.
  return "﻿" + lines.join("\r\n");
}

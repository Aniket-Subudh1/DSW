"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  EMPLOYMENT_TYPE_LABELS,
  slugify,
  WORK_MODE_LABELS,
  type EmploymentType,
  type PublicJob,
  type WorkMode,
} from "@/lib/hiring/types";
import JobMeta from "./JobMeta";

const mono = { fontFamily: "var(--font-geist-mono)" };
const display = { fontFamily: "var(--font-museo-moderno)" };
const sans = { fontFamily: "var(--font-geist-sans)" };

const OTHER_DEPARTMENT = "Other roles";

/** Filterable list of open roles, grouped by department. */
export default function JobBoard({ jobs }: { jobs: PublicJob[] }) {
  const [department, setDepartment] = useState("");
  const [mode, setMode] = useState<WorkMode | "">("");
  const [type, setType] = useState<EmploymentType | "">("");

  const departments = useMemo(
    () => [...new Set(jobs.map((j) => j.department || OTHER_DEPARTMENT))].sort(),
    [jobs]
  );
  const modes = useMemo(() => [...new Set(jobs.map((j) => j.workMode))], [jobs]);
  const types = useMemo(() => [...new Set(jobs.map((j) => j.employmentType))], [jobs]);

  const filtered = jobs.filter(
    (j) =>
      (!department || (j.department || OTHER_DEPARTMENT) === department) &&
      (!mode || j.workMode === mode) &&
      (!type || j.employmentType === type)
  );

  const groups = departments
    .map((d) => ({
      name: d,
      jobs: filtered.filter((j) => (j.department || OTHER_DEPARTMENT) === d),
    }))
    .filter((g) => g.jobs.length > 0);

  const hasFilter = Boolean(department || mode || type);

  return (
    <div>
      {jobs.length > 1 && (
        <div className="mb-10 space-y-3">
          {departments.length > 1 && (
            <ChipRow
              label="Team"
              value={department}
              onChange={setDepartment}
              options={departments.map((d) => ({ value: d, label: d }))}
            />
          )}
          {modes.length > 1 && (
            <ChipRow
              label="Work mode"
              value={mode}
              onChange={(v) => setMode(v as WorkMode | "")}
              options={modes.map((m) => ({ value: m, label: WORK_MODE_LABELS[m] }))}
            />
          )}
          {types.length > 1 && (
            <ChipRow
              label="Type"
              value={type}
              onChange={(v) => setType(v as EmploymentType | "")}
              options={types.map((t) => ({ value: t, label: EMPLOYMENT_TYPE_LABELS[t] }))}
            />
          )}
        </div>
      )}

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
          <p className="text-lg text-white" style={display}>
            No roles match these filters
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setDepartment("");
                setMode("");
                setType("");
              }}
              className="mt-4 text-sm text-white/50 underline underline-offset-4 hover:text-white"
              style={sans}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-12">
          {groups.map((group) => (
            <section key={group.name} aria-labelledby={`dept-${slugify(group.name)}`}>
              <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-white/[0.06] pb-3">
                <h2
                  id={`dept-${slugify(group.name)}`}
                  className="text-[11px] tracking-[0.2em] text-white/45 uppercase"
                  style={mono}
                >
                  {group.name}
                </h2>
                <span className="text-[11px] text-white/30" style={mono}>
                  {group.jobs.length} open {group.jobs.length === 1 ? "role" : "roles"}
                </span>
              </div>
              <ul className="grid grid-cols-1 gap-3">
                {group.jobs.map((job) => (
                  <li key={job.id}>
                    <JobCard job={job} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function JobCard({ job }: { job: PublicJob }) {
  return (
    <Link
      href={`/hire/${job.slug}`}
      className="group flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.05] md:flex-row md:items-center md:justify-between md:p-6"
    >
      <div className="min-w-0">
        <h3 className="text-xl font-bold text-white md:text-2xl" style={display}>
          {job.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm text-white/45" style={sans}>
          {job.summary}
        </p>
        <JobMeta job={job} className="mt-4" />
      </div>
      <span
        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-white/15 px-4 py-2 text-[11px] font-semibold tracking-widest text-white/70 uppercase transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-black md:self-center"
        style={mono}
      >
        View role
        <ArrowUpRight className="size-3.5" aria-hidden />
      </span>
    </Link>
  );
}

function ChipRow({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] tracking-wide transition-colors ${
      active
        ? "border-white bg-white text-black"
        : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white"
    }`;

  return (
    <div className="flex items-center gap-3">
      <span
        className="w-20 shrink-0 text-[10px] tracking-[0.2em] text-white/30 uppercase"
        style={mono}
      >
        {label}
      </span>
      <div
        className="-mr-6 flex gap-2 overflow-x-auto pr-6 pb-1 [scrollbar-width:none]"
        role="group"
        aria-label={`Filter by ${label.toLowerCase()}`}
      >
        <button
          type="button"
          aria-pressed={!value}
          onClick={() => onChange("")}
          className={chip(!value)}
          style={mono}
        >
          All
        </button>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(value === o.value ? "" : o.value)}
            className={chip(value === o.value)}
            style={mono}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

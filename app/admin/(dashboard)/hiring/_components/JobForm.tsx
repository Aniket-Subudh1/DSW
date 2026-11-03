"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  emptyJobInput,
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPES,
  JOB_LIMITS,
  JOB_LIST_FIELDS,
  JOB_LIST_LABELS,
  WORK_MODE_LABELS,
  WORK_MODES,
  type Job,
  type JobInput,
  type JobListField,
  type JobStatus,
} from "@/lib/hiring/types";
import { adminFetch } from "../../../_lib/api";
import {
  Button,
  Card,
  Eyebrow,
  fontMono,
  fontSans,
  inputCls,
  JobStatusBadge,
  SelectField,
} from "../../../_components/ui";

const LIST_PLACEHOLDERS: Record<JobListField, string> = {
  responsibilities: "e.g. Build and ship features across our Next.js products",
  requirements: "e.g. 2+ years with React and TypeScript",
  niceToHave: "e.g. Experience with React Native",
  perks: "e.g. Flexible hours and remote-first culture",
};

function toInput(job?: Job): JobInput {
  if (!job) return emptyJobInput();
  const { title, department, location, workMode, employmentType, experience, salary, summary } =
    job;
  return {
    title,
    department,
    location,
    workMode,
    employmentType,
    experience,
    salary,
    summary,
    responsibilities: [...job.responsibilities],
    requirements: [...job.requirements],
    niceToHave: [...job.niceToHave],
    perks: [...job.perks],
  };
}

/**
 * Create/edit form for a job. Without `job` it creates (draft or published);
 * with `job` it saves edits and offers status transitions.
 */
export default function JobForm({ job, onSaved }: { job?: Job; onSaved: (job: Job) => void }) {
  const [form, setForm] = useState<JobInput>(() => toInput(job));
  const [saving, setSaving] = useState<"save" | JobStatus | null>(null);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // When a save returns a newer version, show the server's cleaned values
  // (trimmed text, empty bullets removed) without remounting the form, so the
  // "Saved." confirmation survives.
  const [syncedVersion, setSyncedVersion] = useState(job?.updatedAt);
  if (job && job.updatedAt !== syncedVersion) {
    setSyncedVersion(job.updatedAt);
    setForm(toInput(job));
  }

  const set = <K extends keyof JobInput>(key: K, value: JobInput[K]) => {
    setSavedAt(null);
    setForm((f) => ({ ...f, [key]: value }));
  };

  function validate(): string | null {
    if (!form.title.trim()) return "Job title is required.";
    if (!form.location.trim()) return "Location is required.";
    if (!form.summary.trim()) return "A short summary is required.";
    return null;
  }

  async function submit(action: "save" | JobStatus) {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(action);
    setError("");
    try {
      const status = action === "save" ? undefined : action;
      const res = job
        ? await adminFetch<{ job: Job }>(`/api/admin/jobs/${job.id}`, {
            method: "PATCH",
            body: JSON.stringify({ ...form, ...(status && { status }) }),
          })
        : await adminFetch<{ job: Job }>("/api/admin/jobs", {
            method: "POST",
            body: JSON.stringify({ ...form, status: status ?? "draft" }),
          });
      setSavedAt(Date.now());
      onSaved(res.job);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save job.");
    } finally {
      setSaving(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void submit(job ? "save" : "draft");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card className="space-y-4 p-5 md:p-6">
          <Eyebrow>Basics</Eyebrow>
          <TextField
            label="Job title"
            required
            value={form.title}
            max={JOB_LIMITS.title}
            onChange={(v) => set("title", v)}
            placeholder="Full Stack Developer"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="Team / department"
              value={form.department}
              max={JOB_LIMITS.department}
              onChange={(v) => set("department", v)}
              placeholder="Engineering"
            />
            <TextField
              label="Location"
              required
              value={form.location}
              max={JOB_LIMITS.location}
              onChange={(v) => set("location", v)}
              placeholder="Bhubaneswar, India"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Work mode"
              value={form.workMode}
              onChange={(v) => v && set("workMode", v as JobInput["workMode"])}
              options={WORK_MODES.map((m) => ({ value: m, label: WORK_MODE_LABELS[m] }))}
              placeholder="Select"
            />
            <SelectField
              label="Employment type"
              value={form.employmentType}
              onChange={(v) => v && set("employmentType", v as JobInput["employmentType"])}
              options={EMPLOYMENT_TYPES.map((t) => ({
                value: t,
                label: EMPLOYMENT_TYPE_LABELS[t],
              }))}
              placeholder="Select"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="Experience"
              value={form.experience}
              max={JOB_LIMITS.experience}
              onChange={(v) => set("experience", v)}
              placeholder="1–3 years"
            />
            <TextField
              label="Salary / stipend (optional)"
              value={form.salary}
              max={JOB_LIMITS.salary}
              onChange={(v) => set("salary", v)}
              placeholder="₹6–10 LPA"
            />
          </div>
          <label className="flex flex-col gap-1.5">
            <span className={cn(fontMono, "text-xs tracking-wide text-white/50")}>
              Summary <span className="text-white">*</span>
            </span>
            <textarea
              value={form.summary}
              maxLength={JOB_LIMITS.summary}
              onChange={(e) => set("summary", e.target.value)}
              rows={5}
              placeholder="A few sentences about the role and the team. Shown at the top of the job page and on the job list."
              className={cn(inputCls, "resize-y")}
            />
            <span className={cn(fontMono, "self-end text-[10px] text-white/30")}>
              {form.summary.length}/{JOB_LIMITS.summary}
            </span>
          </label>
        </Card>

        {JOB_LIST_FIELDS.map((field) => (
          <ListEditor
            key={field}
            label={JOB_LIST_LABELS[field]}
            placeholder={LIST_PLACEHOLDERS[field]}
            items={form[field]}
            onChange={(items) => set(field, items)}
          />
        ))}
      </div>

      {/* Sidebar: status + actions */}
      <div className="space-y-5 lg:sticky lg:top-10 lg:self-start">
        <Card className="space-y-4 p-5">
          <Eyebrow>{job ? "Status" : "Publish"}</Eyebrow>
          {job ? (
            <div className="flex items-center gap-2">
              <JobStatusBadge status={job.status} />
              <span className={cn(fontSans, "text-xs text-white/45")}>
                {job.status === "open"
                  ? "Visible on /hire and accepting applications."
                  : job.status === "draft"
                    ? "Only visible here."
                    : "Hidden from /hire. Applications are kept."}
              </span>
            </div>
          ) : (
            <p className={cn(fontSans, "text-xs text-white/45")}>
              Save as a draft to keep working on it, or publish to show it on /hire straight away.
            </p>
          )}

          {error && (
            <p role="alert" className={cn(fontMono, "text-xs text-red-400")}>
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2">
            {job ? (
              <>
                <Button
                  type="submit"
                  variant="primary"
                  loading={saving === "save"}
                  disabled={Boolean(saving)}
                >
                  Save changes
                </Button>
                {job.status !== "open" && (
                  <Button
                    type="button"
                    variant="secondary"
                    loading={saving === "open"}
                    disabled={Boolean(saving)}
                    onClick={() => submit("open")}
                  >
                    Save &amp; {job.status === "draft" ? "publish" : "reopen"}
                  </Button>
                )}
                {job.status === "open" && (
                  <Button
                    type="button"
                    variant="secondary"
                    loading={saving === "closed"}
                    disabled={Boolean(saving)}
                    onClick={() => submit("closed")}
                  >
                    Save &amp; close job
                  </Button>
                )}
                {job.status !== "draft" && (
                  <Button
                    type="button"
                    variant="ghost"
                    loading={saving === "draft"}
                    disabled={Boolean(saving)}
                    onClick={() => submit("draft")}
                  >
                    Move back to draft
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="primary"
                  loading={saving === "open"}
                  disabled={Boolean(saving)}
                  onClick={() => submit("open")}
                >
                  Publish job
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  loading={saving === "draft"}
                  disabled={Boolean(saving)}
                >
                  Save as draft
                </Button>
              </>
            )}
          </div>
          {savedAt && !saving && !error && (
            <p className={cn(fontMono, "text-[11px] text-emerald-300")} role="status">
              Saved.
            </p>
          )}
        </Card>
      </div>
    </form>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  required,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  max: number;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={cn(fontMono, "text-xs tracking-wide text-white/50")}>
        {label}
        {required && <span className="ml-0.5 text-white">*</span>}
      </span>
      <input
        value={value}
        maxLength={max}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputCls}
      />
    </label>
  );
}

/** Editable bullet list: add with Enter, reorder with arrows, remove with ×. */
function ListEditor({
  label,
  items,
  onChange,
  placeholder,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  const full = items.length >= JOB_LIMITS.listItems;

  function add() {
    const value = draft.trim();
    if (!value || full) return;
    onChange([...items, value]);
    setDraft("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    }
  }

  function move(index: number, delta: -1 | 1) {
    const next = [...items];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <Card className="p-5 md:p-6">
      <div className="flex items-center justify-between">
        <Eyebrow>{label}</Eyebrow>
        <span className={cn(fontMono, "text-[10px] text-white/30")}>
          {items.length}/{JOB_LIMITS.listItems}
        </span>
      </div>

      {items.length > 0 && (
        <ol className="mt-3 space-y-2">
          {items.map((item, i) => (
            <li
              key={i}
              className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] py-1.5 pr-1.5 pl-3"
            >
              <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-white/40" aria-hidden />
              <input
                value={item}
                maxLength={JOB_LIMITS.listItem}
                onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
                aria-label={`${label} item ${i + 1}`}
                className={cn(
                  fontSans,
                  "min-w-0 flex-1 bg-transparent py-1.5 text-sm text-white outline-none"
                )}
              />
              <div className="flex shrink-0">
                <IconButton label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="size-3.5" />
                </IconButton>
                <IconButton
                  label="Move down"
                  disabled={i === items.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="size-3.5" />
                </IconButton>
                <IconButton
                  label="Remove"
                  danger
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                >
                  <X className="size-3.5" />
                </IconButton>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-3 flex gap-2">
        <input
          value={draft}
          maxLength={JOB_LIMITS.listItem}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={full ? "Maximum reached" : placeholder}
          disabled={full}
          aria-label={`Add to ${label}`}
          className={inputCls}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={add}
          disabled={!draft.trim() || full}
          aria-label="Add item"
        >
          <Plus className="size-4" aria-hidden />
          <span className="hidden sm:inline">Add</span>
        </Button>
      </div>
    </Card>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "rounded-lg p-2 text-white/35 transition-colors disabled:pointer-events-none disabled:opacity-25",
        danger ? "hover:bg-red-500/10 hover:text-red-300" : "hover:bg-white/[0.06] hover:text-white"
      )}
    >
      {children}
    </button>
  );
}

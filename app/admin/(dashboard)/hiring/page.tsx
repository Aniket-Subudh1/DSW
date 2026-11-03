"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EMPLOYMENT_TYPE_LABELS,
  JOB_STATUS_LABELS,
  JOB_STATUSES,
  WORK_MODE_LABELS,
  type Job,
  type JobStatus,
  type JobWithCounts,
} from "@/lib/hiring/types";
import { adminFetch, useAdminQuery } from "../../_lib/api";
import { timeAgo } from "../../_lib/format";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Eyebrow,
  FilterChip,
  fontDisplay,
  fontMono,
  fontSans,
  JobStatusBadge,
  Skeleton,
} from "../../_components/ui";
import HiringTabs from "./_components/HiringTabs";

export default function JobsPage() {
  const { data, error, loading, reload, setData } = useAdminQuery<{ jobs: JobWithCounts[] }>(
    "/api/admin/jobs"
  );
  const [filter, setFilter] = useState<JobStatus | "">("");
  const [pendingDelete, setPendingDelete] = useState<JobWithCounts | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const jobs = data?.jobs ?? [];
  const visible = filter ? jobs.filter((j) => j.status === filter) : jobs;
  const counts = Object.fromEntries(
    JOB_STATUSES.map((s) => [s, jobs.filter((j) => j.status === s).length])
  ) as Record<JobStatus, number>;

  function replaceJob(job: Job) {
    if (!data) return;
    setData({
      jobs: data.jobs.map((j) => (j.id === job.id ? { ...j, ...job } : j)),
    });
  }

  async function confirmDelete() {
    if (!pendingDelete || !data) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await adminFetch(`/api/admin/jobs/${pendingDelete.id}`, { method: "DELETE" });
      setData({ jobs: data.jobs.filter((j) => j.id !== pendingDelete.id) });
      setPendingDelete(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete job.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Hiring</Eyebrow>
          <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold md:text-4xl")}>Jobs</h1>
          <p className={cn(fontMono, "mt-1 h-4 text-xs text-white/40")}>
            {data ? `${counts.open} open · ${jobs.length} total` : ""}
          </p>
        </div>
        <Link
          href="/admin/hiring/jobs/new"
          className={cn(
            fontSans,
            "inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-black transition-colors hover:bg-white/90"
          )}
        >
          <Plus className="size-4" aria-hidden /> New job
        </Link>
      </div>

      <HiringTabs />

      {jobs.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <FilterChip
            label={`All (${jobs.length})`}
            active={!filter}
            onClick={() => setFilter("")}
          />
          {JOB_STATUSES.map((s) => (
            <FilterChip
              key={s}
              label={`${JOB_STATUS_LABELS[s]} (${counts[s]})`}
              active={filter === s}
              onClick={() => setFilter(filter === s ? "" : s)}
            />
          ))}
        </div>
      )}

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <div className="grid grid-cols-1 gap-3" aria-busy="true" aria-label="Loading jobs">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          title={jobs.length ? "No jobs with this status" : "No jobs yet"}
          description={
            jobs.length
              ? "Pick a different filter above."
              : "Create your first job post. Save it as a draft, then publish it to show it on /hire."
          }
          action={
            !jobs.length && (
              <Link
                href="/admin/hiring/jobs/new"
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black"
              >
                Create a job
              </Link>
            )
          }
        />
      ) : (
        <ul className={cn("grid grid-cols-1 gap-3 transition-opacity", loading && "opacity-60")}>
          {visible.map((job) => (
            <li key={job.id}>
              <JobRow
                job={job}
                onChanged={replaceJob}
                onDelete={() => {
                  setDeleteError("");
                  setPendingDelete(job);
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this job?"
        description={
          <>
            <span className="text-white">{pendingDelete?.title}</span> will be permanently removed.
            This cannot be undone.
          </>
        }
        confirmLabel="Delete job"
        destructive
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

function JobRow({
  job,
  onChanged,
  onDelete,
}: {
  job: JobWithCounts;
  onChanged: (job: Job) => void;
  onDelete: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function setStatus(status: JobStatus) {
    setPending(true);
    setError("");
    try {
      const res = await adminFetch<{ job: Job }>(`/api/admin/jobs/${job.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      onChanged(res.job);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update job.");
    } finally {
      setPending(false);
    }
  }

  const statusAction =
    job.status === "open"
      ? { label: "Close", next: "closed" as const, variant: "secondary" as const }
      : {
          label: job.status === "draft" ? "Publish" : "Reopen",
          next: "open" as const,
          variant: "primary" as const,
        };

  return (
    <Card className="p-4 md:p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <JobStatusBadge status={job.status} />
            {job.department && (
              <span className={cn(fontMono, "text-[11px] text-white/40")}>{job.department}</span>
            )}
          </div>
          <Link
            href={`/admin/hiring/jobs/${job.id}`}
            className={cn(fontDisplay, "mt-2 block truncate text-xl font-bold hover:underline")}
          >
            {job.title}
          </Link>
          <p className={cn(fontSans, "mt-1 truncate text-sm text-white/45")}>
            {job.location} · {WORK_MODE_LABELS[job.workMode]} ·{" "}
            {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
            {job.experience && ` · ${job.experience}`}
          </p>
          <div
            className={cn(fontMono, "mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]")}
          >
            <Link
              href={`/admin/hiring/applications?jobId=${job.id}`}
              className="inline-flex items-center gap-1.5 text-white/70 hover:text-white"
            >
              <Users className="size-3.5" aria-hidden />
              {job.applicationCount} applicant{job.applicationCount === 1 ? "" : "s"}
              {job.newApplicationCount > 0 && (
                <span className="rounded-full bg-sky-400/15 px-1.5 py-0.5 text-sky-300">
                  {job.newApplicationCount} new
                </span>
              )}
            </Link>
            <span className="text-white/35">Updated {timeAgo(job.updatedAt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 md:shrink-0 md:justify-end">
          <Button
            variant={statusAction.variant}
            loading={pending}
            onClick={() => setStatus(statusAction.next)}
          >
            {statusAction.label}
          </Button>
          <Link
            href={`/admin/hiring/jobs/${job.id}`}
            className={cn(
              fontSans,
              "inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm font-semibold transition-colors hover:bg-white/[0.08]"
            )}
          >
            <Pencil className="size-4" aria-hidden /> Edit
          </Link>
          {job.status === "open" && (
            <a
              href={`/hire/${job.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View public page"
              title="View public page"
              className="inline-flex min-h-10 items-center rounded-xl border border-white/10 bg-white/[0.04] px-3 transition-colors hover:bg-white/[0.08]"
            >
              <ExternalLink className="size-4" aria-hidden />
            </a>
          )}
          <Button
            variant="ghost"
            className="px-3"
            onClick={onDelete}
            disabled={job.applicationCount > 0}
            aria-label="Delete job"
            title={
              job.applicationCount > 0
                ? "Jobs with applicants can't be deleted — close the job instead"
                : "Delete job"
            }
          >
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className={cn(fontMono, "mt-3 text-xs text-red-400")}>
          {error}
        </p>
      )}
    </Card>
  );
}

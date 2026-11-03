"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ApplicationListResponse, Job } from "@/lib/hiring/types";
import { useAdminQuery } from "../../../../_lib/api";
import { timeAgo } from "../../../../_lib/format";
import { LeadAvatar } from "../../../../_components/LeadCard";
import {
  ApplicationStatusBadge,
  Card,
  EmptyState,
  ErrorState,
  Eyebrow,
  fontDisplay,
  fontMono,
  fontSans,
  Skeleton,
} from "../../../../_components/ui";
import JobForm from "../../_components/JobForm";

export default function EditJobPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload, setData } = useAdminQuery<{ job: Job }>(
    id ? `/api/admin/jobs/${encodeURIComponent(id)}` : null
  );

  return (
    <div className="space-y-5">
      <Link
        href="/admin/hiring"
        className={cn(
          fontMono,
          "inline-flex items-center gap-1.5 text-[11px] tracking-widest text-white/40 uppercase transition-colors hover:text-white"
        )}
      >
        <ArrowLeft className="size-3.5" aria-hidden /> All jobs
      </Link>

      {error && !data ? (
        error === "Job not found." ? (
          <EmptyState
            title="Job not found"
            description="It may have been deleted."
            action={
              <Link
                href="/admin/hiring"
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black"
              >
                Back to jobs
              </Link>
            }
          />
        ) : (
          <ErrorState message={error} onRetry={reload} />
        )
      ) : !data ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading job">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <Eyebrow>Edit job</Eyebrow>
              <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold break-words md:text-4xl")}>
                {data.job.title}
              </h1>
              <p className={cn(fontMono, "mt-1 text-xs text-white/40")}>/hire/{data.job.slug}</p>
            </div>
            {data.job.status === "open" && (
              <a
                href={`/hire/${data.job.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  fontSans,
                  "inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold transition-colors hover:bg-white/[0.08]"
                )}
              >
                <ExternalLink className="size-4" aria-hidden /> View public page
              </a>
            )}
          </div>
          {/* key: re-initialise the form when a save returns a new version */}
          <JobForm key={data.job.updatedAt} job={data.job} onSaved={(job) => setData({ job })} />
          <JobApplicants jobId={data.job.id} />
        </>
      )}
    </div>
  );
}

function JobApplicants({ jobId }: { jobId: string }) {
  const { data, error } = useAdminQuery<ApplicationListResponse>(
    `/api/admin/applications?jobId=${jobId}&pageSize=5`
  );

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <Eyebrow>Applicants{data ? ` · ${data.total}` : ""}</Eyebrow>
        {data && data.total > 0 && (
          <Link
            href={`/admin/hiring/applications?jobId=${jobId}`}
            className={cn(fontMono, "text-[11px] text-white/40 hover:text-white")}
          >
            View all →
          </Link>
        )}
      </div>
      {error && !data ? (
        <ErrorState message={error} />
      ) : !data ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : data.applications.length === 0 ? (
        <EmptyState
          title="No applicants yet"
          description="Applications for this job will show up here."
        />
      ) : (
        <Card>
          <ul>
            {data.applications.map((a) => (
              <li key={a.id} className="border-b border-white/[0.06] last:border-0">
                <Link
                  href={`/admin/hiring/applications/${a.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03]"
                >
                  <LeadAvatar name={a.name} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className={cn(fontSans, "truncate text-sm font-semibold")}>{a.name}</p>
                    <p className={cn(fontSans, "truncate text-xs text-white/45")}>{a.email}</p>
                  </div>
                  <ApplicationStatusBadge status={a.status} />
                  <span className={cn(fontMono, "hidden text-[11px] text-white/40 sm:inline")}>
                    {timeAgo(a.submittedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}

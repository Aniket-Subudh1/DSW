"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Linkedin,
  Mail,
  MessageCircle,
  Phone,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  formatBytes,
  type Application,
  type ApplicationStatus,
} from "@/lib/hiring/types";
import { normalisePhone, safeHttpUrl } from "@/lib/leads/types";
import { adminFetch, useAdminQuery } from "../../../../_lib/api";
import { formatDateTime, timeAgo } from "../../../../_lib/format";
import { LeadAvatar } from "../../../../_components/LeadCard";
import {
  ActionLink,
  CopyButton,
  DetailRow,
  NotesPanel,
  SourceDetailRow,
} from "../../../../_components/detail";
import {
  APPLICATION_STATUS_DOT,
  ApplicationStatusBadge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Eyebrow,
  fontDisplay,
  fontMono,
  fontSans,
  Skeleton,
} from "../../../../_components/ui";

type Response = { application: Application };

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload, setData } = useAdminQuery<Response>(
    id ? `/api/admin/applications/${encodeURIComponent(id)}` : null
  );

  return (
    <div className="space-y-5">
      <Link
        href="/admin/hiring/applications"
        className={cn(
          fontMono,
          "inline-flex items-center gap-1.5 text-[11px] tracking-widest text-white/40 uppercase transition-colors hover:text-white"
        )}
      >
        <ArrowLeft className="size-3.5" aria-hidden /> All applications
      </Link>

      {error && !data ? (
        error === "Application not found." ? (
          <EmptyState
            title="Application not found"
            description="It may have been deleted."
            action={
              <Link
                href="/admin/hiring/applications"
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black"
              >
                Back to applications
              </Link>
            }
          />
        ) : (
          <ErrorState message={error} onRetry={reload} />
        )
      ) : !data ? (
        <div
          className="grid grid-cols-1 gap-5 lg:grid-cols-3"
          aria-busy="true"
          aria-label="Loading application"
        >
          <div className="space-y-5 lg:col-span-2">
            <Skeleton className="h-52 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
          <div className="space-y-5">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
      ) : (
        <ApplicationDetail
          application={data.application}
          onChange={(application) => setData({ application })}
        />
      )}
    </div>
  );
}

function ApplicationDetail({
  application: a,
  onChange,
}: {
  application: Application;
  onChange: (application: Application) => void;
}) {
  const phone = normalisePhone(a.phone);
  const linkedin = safeHttpUrl(a.linkedin);
  const portfolio = safeHttpUrl(a.portfolio);
  const mailto = `mailto:${encodeURIComponent(a.email)}?subject=${encodeURIComponent(
    `Your application for ${a.jobTitle} at Devsomeware`
  )}`;
  const endpoint = `/api/admin/applications/${encodeURIComponent(a.id)}`;
  const resumeUrl = `${endpoint}/resume`;
  const isPdf = a.resume.contentType === "application/pdf";

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="min-w-0 space-y-5 lg:col-span-2">
        {/* Header */}
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-[#1a1a2e] to-[#16213e] px-5 py-6 md:px-7">
            <div className="flex items-start gap-4">
              <LeadAvatar name={a.name} className="size-14 text-base" />
              <div className="min-w-0 flex-1">
                <h1 className={cn(fontDisplay, "text-2xl font-bold break-words md:text-3xl")}>
                  {a.name}
                </h1>
                <p className={cn(fontSans, "mt-1 text-sm break-words text-white/60")}>
                  Applied for{" "}
                  <Link
                    href={`/admin/hiring/jobs/${a.jobId}`}
                    className="text-white hover:underline"
                  >
                    {a.jobTitle}
                  </Link>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <ApplicationStatusBadge status={a.status} />
                  <span className={cn(fontMono, "text-[11px] text-white/40")}>
                    {timeAgo(a.submittedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
            <ActionLink href={mailto} icon={<Mail className="size-4" />} label="Email" primary />
            {phone && (
              <ActionLink
                href={`tel:${phone.tel}`}
                icon={<Phone className="size-4" />}
                label="Call"
              />
            )}
            {phone && (
              <ActionLink
                href={`https://wa.me/${phone.wa}`}
                external
                icon={<MessageCircle className="size-4" />}
                label="WhatsApp"
              />
            )}
            {linkedin && (
              <ActionLink
                href={linkedin}
                external
                icon={<Linkedin className="size-4" />}
                label="LinkedIn"
              />
            )}
            {portfolio && (
              <ActionLink
                href={portfolio}
                external
                icon={<Globe className="size-4" />}
                label="Portfolio"
              />
            )}
            <CopyButton value={a.email} label="Copy email" />
          </div>
        </Card>

        {/* Resume */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 px-5 py-4 md:px-7">
            <FileText className="size-5 text-white/50" aria-hidden />
            <div className="min-w-0 flex-1">
              <Eyebrow>Resume</Eyebrow>
              <p className={cn(fontSans, "mt-0.5 truncate text-sm text-white")}>
                {a.resume.filename}{" "}
                <span className={cn(fontMono, "text-[11px] text-white/40")}>
                  {formatBytes(a.resume.size)}
                </span>
              </p>
            </div>
            <div className="flex gap-2">
              {isPdf && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    fontSans,
                    "inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm font-semibold transition-colors hover:bg-white/[0.08]"
                  )}
                >
                  <ExternalLink className="size-4" aria-hidden />
                  <span className="hidden sm:inline">Open</span>
                </a>
              )}
              <a
                href={`${resumeUrl}?download=1`}
                className={cn(
                  fontSans,
                  "inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-semibold text-black transition-colors hover:bg-white/90"
                )}
              >
                <Download className="size-4" aria-hidden /> Download
              </a>
            </div>
          </div>
          {isPdf ? (
            <iframe
              src={`${resumeUrl}#view=FitH`}
              title={`Resume of ${a.name}`}
              className="hidden h-[75vh] w-full border-t border-white/[0.06] bg-white md:block"
            />
          ) : (
            <p
              className={cn(
                fontSans,
                "border-t border-white/[0.06] px-5 py-4 text-xs text-white/45 md:px-7"
              )}
            >
              Word documents can&apos;t be previewed in the browser — download to view.
            </p>
          )}
        </Card>

        {/* Details */}
        <Card>
          <div className="px-5 pt-5 md:px-7">
            <Eyebrow>Details</Eyebrow>
          </div>
          <dl className={cn(fontSans, "mt-3 text-sm")}>
            <DetailRow label="Email">
              <a href={mailto} className="break-all text-sky-300 hover:underline">
                {a.email}
              </a>
            </DetailRow>
            <DetailRow label="Phone">
              {phone ? (
                <a href={`tel:${phone.tel}`} className="text-sky-300 hover:underline">
                  {a.phone}
                </a>
              ) : (
                a.phone
              )}
            </DetailRow>
            {a.location && <DetailRow label="Location">{a.location}</DetailRow>}
            {a.experienceYears !== undefined && (
              <DetailRow label="Experience">{a.experienceYears} years</DetailRow>
            )}
            {a.linkedin && (
              <DetailRow label="LinkedIn">
                {linkedin ? (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-sky-300 hover:underline"
                  >
                    {a.linkedin}
                  </a>
                ) : (
                  <span className="break-all">{a.linkedin}</span>
                )}
              </DetailRow>
            )}
            {a.portfolio && (
              <DetailRow label="Portfolio">
                {portfolio ? (
                  <a
                    href={portfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-sky-300 hover:underline"
                  >
                    {a.portfolio}
                  </a>
                ) : (
                  <span className="break-all">{a.portfolio}</span>
                )}
              </DetailRow>
            )}
            <DetailRow label="Applied">{formatDateTime(a.submittedAt)}</DetailRow>
            <SourceDetailRow attribution={a.attribution} />
            <DetailRow label="Application ID">
              <span className={cn(fontMono, "text-xs break-all text-white/60")}>{a.id}</span>
            </DetailRow>
          </dl>
        </Card>

        {a.coverNote && (
          <Card className="p-5 md:p-7">
            <Eyebrow>Why them</Eyebrow>
            <p
              className={cn(
                fontSans,
                "mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-white/80"
              )}
            >
              {a.coverNote}
            </p>
          </Card>
        )}
      </div>

      <div className="space-y-5">
        <StatusPicker application={a} onChange={onChange} />
        <NotesPanel
          notes={a.notes}
          endpoint={endpoint}
          placeholder="Interview feedback, next steps, salary expectations…"
          onUpdated={(res: Response) => onChange(res.application)}
        />
        <DangerZone application={a} />
      </div>
    </div>
  );
}

function StatusPicker({
  application,
  onChange,
}: {
  application: Application;
  onChange: (application: Application) => void;
}) {
  const [pending, setPending] = useState<ApplicationStatus | null>(null);
  const [error, setError] = useState("");

  async function setStatus(status: ApplicationStatus) {
    if (status === application.status || pending) return;
    setPending(status);
    setError("");
    try {
      const res = await adminFetch<Response>(
        `/api/admin/applications/${encodeURIComponent(application.id)}`,
        { method: "PATCH", body: JSON.stringify({ status }) }
      );
      onChange(res.application);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setPending(null);
    }
  }

  return (
    <Card className="p-5">
      <Eyebrow>Stage</Eyebrow>
      <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Application stage">
        {APPLICATION_STATUSES.map((status) => {
          const active = application.status === status;
          return (
            <button
              key={status}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={Boolean(pending)}
              onClick={() => setStatus(status)}
              className={cn(
                fontSans,
                "flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm transition-colors disabled:cursor-wait",
                active
                  ? "border-white/40 bg-white/[0.1] text-white"
                  : "border-white/[0.08] bg-white/[0.02] text-white/55 hover:border-white/20 hover:text-white",
                pending === status && "animate-pulse"
              )}
            >
              <span
                className={cn("size-2 rounded-full", APPLICATION_STATUS_DOT[status])}
                aria-hidden
              />
              {APPLICATION_STATUS_LABELS[status]}
              {active && <Check className="ml-auto size-4" aria-hidden />}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className={cn(fontMono, "mt-3 text-xs text-red-400")}>
          {error}
        </p>
      )}
    </Card>
  );
}

function DangerZone({ application }: { application: Application }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setDeleting(true);
    setError("");
    try {
      await adminFetch(`/api/admin/applications/${encodeURIComponent(application.id)}`, {
        method: "DELETE",
      });
      router.replace("/admin/hiring/applications");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete application.");
      setDeleting(false);
    }
  }

  return (
    <Card className="p-5">
      <Eyebrow>Danger zone</Eyebrow>
      <p className={cn(fontSans, "mt-2 text-xs text-white/40")}>
        Use this for spam, test submissions, or data-deletion requests.
      </p>
      <Button
        variant="danger"
        className="mt-3 w-full"
        onClick={() => {
          setError("");
          setConfirmOpen(true);
        }}
      >
        <Trash2 className="size-4" aria-hidden /> Delete application
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        title="Delete this application?"
        description={
          <>
            The application from <span className="text-white">{application.name}</span>, their
            resume and all notes will be permanently removed. This cannot be undone.
          </>
        }
        confirmLabel="Delete application"
        destructive
        loading={deleting}
        error={error}
        onConfirm={remove}
        onCancel={() => setConfirmOpen(false)}
      />
    </Card>
  );
}

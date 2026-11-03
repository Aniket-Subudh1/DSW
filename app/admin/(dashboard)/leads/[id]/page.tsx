"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, Linkedin, Mail, MessageCircle, Phone, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LEAD_STATUSES,
  normalisePhone,
  safeHttpUrl,
  STATUS_LABELS,
  type Lead,
  type LeadStatus,
} from "@/lib/leads/types";
import { adminFetch, useAdminQuery } from "../../../_lib/api";
import { formatDateTime, timeAgo } from "../../../_lib/format";
import { LeadAvatar } from "../../../_components/LeadCard";
import {
  ActionLink,
  CopyButton,
  DetailRow,
  NotesPanel,
  SourceDetailRow,
} from "../../../_components/detail";
import {
  Button,
  ConfirmDialog,
  Card,
  EmptyState,
  ErrorState,
  Eyebrow,
  fontDisplay,
  fontMono,
  fontSans,
  Skeleton,
  STATUS_DOT,
  StatusBadge,
  TypeBadge,
} from "../../../_components/ui";

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload, setData } = useAdminQuery<{ lead: Lead }>(
    id ? `/api/admin/leads/${encodeURIComponent(id)}` : null
  );

  return (
    <div className="space-y-5">
      <Link
        href="/admin/leads"
        className={cn(
          fontMono,
          "inline-flex items-center gap-1.5 text-[11px] tracking-widest text-white/40 uppercase transition-colors hover:text-white"
        )}
      >
        <ArrowLeft className="size-3.5" aria-hidden /> All leads
      </Link>

      {error && !data ? (
        error === "Lead not found." ? (
          <EmptyState
            title="Lead not found"
            description="It may have been deleted."
            action={
              <Link
                href="/admin/leads"
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black"
              >
                Back to leads
              </Link>
            }
          />
        ) : (
          <ErrorState message={error} onRetry={reload} />
        )
      ) : !data ? (
        <DetailSkeleton />
      ) : (
        <LeadDetail lead={data.lead} onChange={(lead) => setData({ lead })} />
      )}
    </div>
  );
}

function LeadDetail({ lead, onChange }: { lead: Lead; onChange: (lead: Lead) => void }) {
  const phone = normalisePhone(lead.phone);
  const linkedin = safeHttpUrl(lead.linkedin);
  const mailto = `mailto:${encodeURIComponent(lead.email)}?subject=${encodeURIComponent(
    `Re: Your enquiry to Devsomeware — ${lead.company}`
  )}`;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {/* Header */}
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-[#1a1a2e] to-[#16213e] px-5 py-6 md:px-7">
            <div className="flex items-start gap-4">
              <LeadAvatar name={lead.name} className="size-14 text-base" />
              <div className="min-w-0 flex-1">
                <h1 className={cn(fontDisplay, "text-2xl font-bold break-words md:text-3xl")}>
                  {lead.name}
                </h1>
                <p className={cn(fontSans, "mt-1 text-sm break-words text-white/60")}>
                  {lead.role} · {lead.company}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={lead.status} />
                  <TypeBadge type={lead.type} />
                  <span className={cn(fontMono, "text-[11px] text-white/40")}>
                    {timeAgo(lead.submittedAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick actions */}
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
            <CopyButton value={lead.email} label="Copy email" />
          </div>
        </Card>

        {/* Details */}
        <Card>
          <div className="px-5 pt-5 md:px-7">
            <Eyebrow>Details</Eyebrow>
          </div>
          <dl className={cn(fontSans, "mt-3 text-sm")}>
            <DetailRow label="Email">
              <a href={mailto} className="break-all text-sky-300 hover:underline">
                {lead.email}
              </a>
            </DetailRow>
            {lead.phone && (
              <DetailRow label="Phone">
                {phone ? (
                  <a href={`tel:${phone.tel}`} className="text-sky-300 hover:underline">
                    {lead.phone}
                  </a>
                ) : (
                  lead.phone
                )}
              </DetailRow>
            )}
            <DetailRow label="Company">{lead.company}</DetailRow>
            <DetailRow label="Role">{lead.role}</DetailRow>
            {lead.revenue && <DetailRow label="Revenue">{lead.revenue}</DetailRow>}
            {lead.stage && <DetailRow label="Stage">{lead.stage}</DetailRow>}
            {lead.linkedin && (
              <DetailRow label="LinkedIn">
                {linkedin ? (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-sky-300 hover:underline"
                  >
                    {lead.linkedin}
                  </a>
                ) : (
                  <span className="break-all">{lead.linkedin}</span>
                )}
              </DetailRow>
            )}
            <DetailRow label="Submitted">{formatDateTime(lead.submittedAt)}</DetailRow>
            <SourceDetailRow attribution={lead.attribution} />
            {lead.lastContactedAt && (
              <DetailRow label="Last contacted">{formatDateTime(lead.lastContactedAt)}</DetailRow>
            )}
            <DetailRow label="Submission ID">
              <span className={cn(fontMono, "text-xs break-all text-white/60")}>{lead.id}</span>
            </DetailRow>
          </dl>
        </Card>

        {lead.message && (
          <Card className="p-5 md:p-7">
            <Eyebrow>Message</Eyebrow>
            <p
              className={cn(
                fontSans,
                "mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-white/80"
              )}
            >
              {lead.message}
            </p>
          </Card>
        )}
      </div>

      <div className="space-y-5">
        <StatusPicker lead={lead} onChange={onChange} />
        <NotesPanel
          notes={lead.notes}
          endpoint={`/api/admin/leads/${encodeURIComponent(lead.id)}`}
          placeholder="Call summary, next steps, budget…"
          onUpdated={(res: { lead: Lead }) => onChange(res.lead)}
        />
        <DangerZone lead={lead} />
      </div>
    </div>
  );
}

function StatusPicker({ lead, onChange }: { lead: Lead; onChange: (lead: Lead) => void }) {
  const [pending, setPending] = useState<LeadStatus | null>(null);
  const [error, setError] = useState("");

  async function setStatus(status: LeadStatus) {
    if (status === lead.status || pending) return;
    setPending(status);
    setError("");
    try {
      const res = await adminFetch<{ lead: Lead }>(
        `/api/admin/leads/${encodeURIComponent(lead.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );
      onChange(res.lead);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setPending(null);
    }
  }

  return (
    <Card className="p-5">
      <Eyebrow>Status</Eyebrow>
      <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Lead status">
        {LEAD_STATUSES.map((status) => {
          const active = lead.status === status;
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
              <span className={cn("size-2 rounded-full", STATUS_DOT[status])} aria-hidden />
              {STATUS_LABELS[status]}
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

function DangerZone({ lead }: { lead: Lead }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setDeleting(true);
    setError("");
    try {
      await adminFetch(`/api/admin/leads/${encodeURIComponent(lead.id)}`, { method: "DELETE" });
      router.replace("/admin/leads");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete lead.");
      setDeleting(false);
    }
  }

  return (
    <Card className="p-5">
      <Eyebrow>Danger zone</Eyebrow>
      <p className={cn(fontSans, "mt-2 text-xs text-white/40")}>
        Use this for spam or test submissions.
      </p>
      <Button
        variant="danger"
        className="mt-3 w-full"
        onClick={() => {
          setError("");
          setConfirmOpen(true);
        }}
      >
        <Trash2 className="size-4" aria-hidden /> Delete lead
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this lead?"
        description={
          <>
            The enquiry from <span className="text-white">{lead.name}</span> ({lead.company}) and
            all its notes will be permanently removed. This cannot be undone.
          </>
        }
        confirmLabel="Delete lead"
        destructive
        loading={deleting}
        error={error}
        onConfirm={remove}
        onCancel={() => setConfirmOpen(false)}
      />
    </Card>
  );
}

function DetailSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-5 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading lead"
    >
      <div className="space-y-5 lg:col-span-2">
        <Skeleton className="h-52 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <div className="space-y-5">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    </div>
  );
}

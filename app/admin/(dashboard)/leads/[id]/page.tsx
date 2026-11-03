"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Check, Copy, Linkedin, Mail, MessageCircle, Phone, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LEAD_STATUSES,
  NOTE_MAX_LENGTH,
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
  Button,
  ConfirmDialog,
  Card,
  EmptyState,
  ErrorState,
  Eyebrow,
  fontDisplay,
  fontMono,
  fontSans,
  inputCls,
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
        <NotesPanel lead={lead} onChange={onChange} />
        <DangerZone lead={lead} />
      </div>
    </div>
  );
}

function ActionLink({
  href,
  icon,
  label,
  external,
  primary,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  external?: boolean;
  primary?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
      className={cn(
        fontSans,
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors",
        primary
          ? "bg-white text-black hover:bg-white/90"
          : "border border-white/10 bg-white/[0.04] text-white hover:bg-white/[0.08]"
      )}
    >
      <span aria-hidden>{icon}</span>
      {label}
    </a>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback for browsers/contexts without the async clipboard API.
      const el = document.createElement("textarea");
      el.value = value;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        fontSans,
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-white transition-colors hover:bg-white/[0.08]"
      )}
    >
      {copied ? (
        <Check className="size-4 text-emerald-300" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 border-b border-white/[0.06] px-5 py-3 last:border-0 md:grid-cols-[10rem_minmax(0,1fr)] md:px-7">
      <dt className="font-semibold text-white/45">{label}</dt>
      <dd className="min-w-0 break-words text-white">{children}</dd>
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

function NotesPanel({ lead, onChange }: { lead: Lead; onChange: (lead: Lead) => void }) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const [error, setError] = useState("");
  const notes = [...lead.notes].reverse();
  const endpoint = `/api/admin/leads/${encodeURIComponent(lead.id)}`;

  async function addNote(e: FormEvent) {
    e.preventDefault();
    const note = text.trim();
    if (!note || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await adminFetch<{ lead: Lead }>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ note }),
      });
      onChange(res.lead);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add note.");
    } finally {
      setSaving(false);
    }
  }

  async function removeNote() {
    if (!pendingRemoveId) return;
    setRemoving(true);
    setRemoveError("");
    try {
      const res = await adminFetch<{ lead: Lead }>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ removeNoteId: pendingRemoveId }),
      });
      onChange(res.lead);
      setPendingRemoveId(null);
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Failed to delete note.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Card className="p-5">
      <Eyebrow>Notes</Eyebrow>
      <form onSubmit={addNote} className="mt-3 space-y-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={NOTE_MAX_LENGTH}
          placeholder="Call summary, next steps, budget…"
          aria-label="New note"
          className={cn(inputCls, "resize-none")}
        />
        <div className="flex items-center justify-between">
          <span className={cn(fontMono, "text-[10px] text-white/30")}>
            {text.length}/{NOTE_MAX_LENGTH}
          </span>
          <Button type="submit" variant="primary" loading={saving} disabled={!text.trim()}>
            Add note
          </Button>
        </div>
      </form>

      {error && (
        <p role="alert" className={cn(fontMono, "mt-3 text-xs text-red-400")}>
          {error}
        </p>
      )}

      {notes.length > 0 && (
        <ol className="mt-5 space-y-3 border-t border-white/[0.06] pt-4">
          {notes.map((note) => (
            <li
              key={note.id}
              className="group rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
            >
              <p className={cn(fontSans, "text-sm break-words whitespace-pre-wrap text-white/85")}>
                {note.text}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={cn(fontMono, "text-[10px] text-white/35")}
                  title={formatDateTime(note.createdAt)}
                >
                  {note.author} · {timeAgo(note.createdAt)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRemoveError("");
                    setPendingRemoveId(note.id);
                  }}
                  className="rounded-lg p-1.5 text-white/30 transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
                  aria-label="Delete note"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <ConfirmDialog
        open={pendingRemoveId !== null}
        title="Delete this note?"
        confirmLabel="Delete"
        destructive
        loading={removing}
        error={removeError}
        onConfirm={removeNote}
        onCancel={() => setPendingRemoveId(null)}
      />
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

"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Check, Copy, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { CHANNEL_LABELS, type Attribution } from "@/lib/analytics/types";
import { NOTE_MAX_LENGTH, type LeadNote } from "@/lib/leads/types";
import { adminFetch } from "../_lib/api";
import { formatDateTime, timeAgo } from "../_lib/format";
import { Button, Card, ConfirmDialog, Eyebrow, fontMono, fontSans, inputCls } from "./ui";

/** Building blocks shared by the lead and application detail pages. */

export function ActionLink({
  href,
  icon,
  label,
  external,
  primary,
  download,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  external?: boolean;
  primary?: boolean;
  download?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
      {...(download && { download: true })}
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

export function CopyButton({ value, label }: { value: string; label: string }) {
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

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 border-b border-white/[0.06] px-5 py-3 last:border-0 md:grid-cols-[10rem_minmax(0,1fr)] md:px-7">
      <dt className="font-semibold text-white/45">{label}</dt>
      <dd className="min-w-0 break-words text-white">{children}</dd>
    </div>
  );
}

/**
 * Notes list + composer. PATCHes `{ note }` / `{ removeNoteId }` to `endpoint`
 * and hands the API response to `onUpdated`.
 */
export function NotesPanel<T>({
  notes: rawNotes,
  endpoint,
  onUpdated,
  placeholder,
}: {
  notes: LeadNote[];
  endpoint: string;
  onUpdated: (response: T) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const [error, setError] = useState("");
  const notes = [...rawNotes].reverse();

  async function addNote(e: FormEvent) {
    e.preventDefault();
    const note = text.trim();
    if (!note || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await adminFetch<T>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ note }),
      });
      onUpdated(res);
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
      const res = await adminFetch<T>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ removeNoteId: pendingRemoveId }),
      });
      onUpdated(res);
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
          placeholder={placeholder}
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

/** "Came from" row for leads and applications that carry analytics attribution. */
export function SourceDetailRow({ attribution }: { attribution?: Attribution }) {
  if (!attribution) return null;
  const campaign = [attribution.utmCampaign, attribution.utmMedium].filter(Boolean).join(" · ");
  return (
    <DetailRow label="Came from">
      <span className="font-semibold">{attribution.source}</span>{" "}
      <span className={cn(fontMono, "text-[11px] text-white/45")}>
        {CHANNEL_LABELS[attribution.channel] ?? attribution.channel}
      </span>
      <span className="mt-0.5 block text-xs text-white/45">
        Landed on {attribution.landingPage}
        {attribution.referrerHost && ` · via ${attribution.referrerHost}`}
        {campaign && ` · ${campaign}`}
      </span>
    </DetailRow>
  );
}

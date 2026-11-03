"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import { AlertCircle, ChevronDown, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, TYPE_LABELS, type LeadStatus, type LeadType } from "@/lib/leads/types";
import {
  APPLICATION_STATUS_LABELS,
  JOB_STATUS_LABELS,
  type ApplicationStatus,
  type JobStatus,
} from "@/lib/hiring/types";

/** Keeps a ref pointing at the latest value, so effects can read it without re-running. */
function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

/* Typography helpers matching the marketing site. */
export const fontDisplay = "font-[family-name:var(--font-museo-moderno)]";
export const fontMono = "font-[family-name:var(--font-geist-mono)]";
export const fontSans = "font-[family-name:var(--font-geist-sans)]";

export const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition-all focus:border-white/30 focus:bg-white/[0.07]";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-white/[0.08] bg-white/[0.03]", className)}>
      {children}
    </div>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn(fontMono, "text-[10px] tracking-[0.2em] text-white/40 uppercase", className)}>
      {children}
    </p>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-white text-black hover:bg-white/90",
  secondary: "border border-white/10 bg-white/[0.04] text-white hover:bg-white/[0.08]",
  ghost: "text-white/60 hover:bg-white/[0.06] hover:text-white",
  danger: "border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
};

export function Button({
  variant = "secondary",
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={cn(
        fontSans,
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        BUTTON_VARIANTS[variant],
        className
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  contacted: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  qualified: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  proposal: "border-indigo-400/30 bg-indigo-400/10 text-indigo-300",
  won: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  lost: "border-white/15 bg-white/[0.04] text-white/45",
};

export const STATUS_DOT: Record<LeadStatus, string> = {
  new: "bg-sky-400",
  contacted: "bg-amber-400",
  qualified: "bg-violet-400",
  proposal: "bg-indigo-400",
  won: "bg-emerald-400",
  lost: "bg-white/30",
};

export function StatusBadge({ status, className }: { status: LeadStatus; className?: string }) {
  return (
    <span
      className={cn(
        fontMono,
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] tracking-wide whitespace-nowrap",
        STATUS_STYLES[status],
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", STATUS_DOT[status])} aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function TypeBadge({ type }: { type: LeadType }) {
  return (
    <span
      className={cn(
        fontMono,
        "inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] tracking-wide whitespace-nowrap text-white/60"
      )}
    >
      {TYPE_LABELS[type]}
    </span>
  );
}

const BADGE_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] tracking-wide whitespace-nowrap";

const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, string> = {
  new: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  screening: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  interview: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  offer: "border-indigo-400/30 bg-indigo-400/10 text-indigo-300",
  hired: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  rejected: "border-white/15 bg-white/[0.04] text-white/45",
};

export const APPLICATION_STATUS_DOT: Record<ApplicationStatus, string> = {
  new: "bg-sky-400",
  screening: "bg-amber-400",
  interview: "bg-violet-400",
  offer: "bg-indigo-400",
  hired: "bg-emerald-400",
  rejected: "bg-white/30",
};

export function ApplicationStatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <span className={cn(fontMono, BADGE_BASE, APPLICATION_STATUS_STYLES[status], className)}>
      <span className={cn("size-1.5 rounded-full", APPLICATION_STATUS_DOT[status])} aria-hidden />
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  );
}

const JOB_STATUS_STYLES: Record<JobStatus, string> = {
  open: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  draft: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  closed: "border-white/15 bg-white/[0.04] text-white/45",
};

const JOB_STATUS_DOT: Record<JobStatus, string> = {
  open: "bg-emerald-400",
  draft: "bg-amber-400",
  closed: "bg-white/30",
};

export function JobStatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  return (
    <span className={cn(fontMono, BADGE_BASE, JOB_STATUS_STYLES[status], className)}>
      <span className={cn("size-1.5 rounded-full", JOB_STATUS_DOT[status])} aria-hidden />
      {JOB_STATUS_LABELS[status]}
    </span>
  );
}

/** Pill-style filter toggle used above admin lists. */
export function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        fontMono,
        "shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] tracking-wide transition-colors",
        active
          ? "border-white bg-white text-black"
          : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white"
      )}
    >
      {label}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2 className={cn("size-5 animate-spin text-white/40", className)} aria-label="Loading" />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-white/[0.06]", className)} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/[0.06] px-6 py-10 text-center"
    >
      <AlertCircle className="size-6 text-red-300" aria-hidden />
      <p className={cn(fontSans, "text-sm text-red-200")}>{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
      <p className={cn(fontDisplay, "text-lg text-white")}>{title}</p>
      {description && (
        <p className={cn(fontSans, "max-w-sm text-sm text-white/45")}>{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/**
 * Bottom sheet on mobile, centered modal on desktop. Closes on Escape and
 * backdrop click, locks body scroll, and moves focus into the panel.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useLatest(onClose);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.();
    };
  }, [open, onCloseRef]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center md:p-6">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative flex max-h-[85dvh] w-full flex-col rounded-t-3xl border-t border-white/10 bg-[#0b0b0b] outline-none md:max-w-lg md:rounded-3xl md:border md:shadow-[0_24px_64px_rgba(0,0,0,0.6)]"
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h2 className={cn(fontDisplay, "text-lg font-bold")}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="border-t border-white/[0.06] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = "Any",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={cn(fontMono, "text-xs tracking-wide text-white/50")}>{label}</span>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputCls, "appearance-none bg-[#0f0f0f] pr-10")}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-white/30"
          aria-hidden
        />
      </div>
    </label>
  );
}

/**
 * Themed replacement for window.confirm(). Escape and backdrop click cancel
 * (unless the action is in progress); focus starts on the safe "Cancel" button.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  destructive,
  loading,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useLatest(onCancel);
  const loadingRef = useLatest(Boolean(loading));

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loadingRef.current) onCancelRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      previouslyFocused?.focus?.();
    };
  }, [open, onCancelRef, loadingRef]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => !loading && onCancel()}
        aria-hidden
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={description ? "confirm-description" : undefined}
        className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-[#0b0b0b] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
      >
        <h2 id="confirm-title" className={cn(fontDisplay, "text-lg font-bold")}>
          {title}
        </h2>
        {description && (
          <div id="confirm-description" className={cn(fontSans, "mt-2 text-sm text-white/55")}>
            {description}
          </div>
        )}
        {error && (
          <p role="alert" className={cn(fontMono, "mt-3 text-xs text-red-400")}>
            {error}
          </p>
        )}
        <div className="mt-6 flex gap-3">
          <Button
            ref={cancelRef}
            variant="secondary"
            className="flex-1"
            disabled={loading}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            variant={destructive ? "danger" : "primary"}
            className="flex-1"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

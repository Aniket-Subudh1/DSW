import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Lead } from "@/lib/leads/types";
import { initials, timeAgo } from "../_lib/format";
import { fontMono, fontSans, StatusBadge, TypeBadge } from "./ui";

export function LeadAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        fontMono,
        "flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-[#1a1a2e] to-[#16213e] text-xs font-semibold text-white/80",
        className
      )}
    >
      {initials(name)}
    </span>
  );
}

export function SelectBox({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
        checked ? "border-white bg-white text-black" : "border-white/25 bg-white/[0.03]",
        className
      )}
    >
      {checked && <Check className="size-3.5" strokeWidth={3} />}
    </span>
  );
}

const cardCls =
  "group flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors";

/**
 * Compact lead summary used in lists on mobile and in the overview.
 * Navigates to the lead by default; in selection mode it toggles selection instead.
 */
export function LeadCard({
  lead,
  selectable,
  selected = false,
  onToggle,
}: {
  lead: Lead;
  selectable?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
}) {
  const body = (
    <>
      {selectable ? <SelectBox checked={selected} /> : null}
      <LeadAvatar name={lead.name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              fontSans,
              "line-clamp-2 min-w-0 text-sm font-semibold break-words text-white"
            )}
          >
            {lead.name}
          </p>
          <span
            className={cn(fontMono, "mt-0.5 shrink-0 text-[11px] whitespace-nowrap text-white/35")}
          >
            {timeAgo(lead.submittedAt)}
          </span>
        </div>
        <p className={cn(fontSans, "mt-0.5 line-clamp-2 text-xs break-words text-white/50")}>
          {lead.role} · {lead.company}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={lead.status} />
          <TypeBadge type={lead.type} />
        </div>
      </div>
      {!selectable && (
        <ChevronRight
          className="size-4 shrink-0 text-white/20 transition-colors group-hover:text-white/50"
          aria-hidden
        />
      )}
    </>
  );

  if (selectable) {
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select ${lead.name}`}
        onClick={() => onToggle?.(lead.id)}
        className={cn(
          cardCls,
          selected
            ? "border-white/40 bg-white/[0.08]"
            : "border-white/[0.08] bg-white/[0.03] hover:border-white/15"
        )}
      >
        {body}
      </button>
    );
  }

  return (
    <Link
      href={`/admin/leads/${lead.id}`}
      className={cn(
        cardCls,
        "border-white/[0.08] bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.05]"
      )}
    >
      {body}
    </Link>
  );
}

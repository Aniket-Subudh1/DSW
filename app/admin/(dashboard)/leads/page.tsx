"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LEAD_STATUSES,
  LEAD_TYPES,
  REVENUE_OPTIONS,
  STAGE_OPTIONS,
  STATUS_LABELS,
  TYPE_LABELS,
  type LeadListResponse,
} from "@/lib/leads/types";
import { adminFetch, useAdminQuery } from "../../_lib/api";
import { formatDateTime, localDayStartIso, timeAgo } from "../../_lib/format";
import { LeadAvatar, LeadCard, SelectBox } from "../../_components/LeadCard";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Eyebrow,
  fontDisplay,
  fontMono,
  fontSans,
  inputCls,
  SelectField,
  Sheet,
  Skeleton,
  StatusBadge,
  TypeBadge,
} from "../../_components/ui";

/** Filters that live in the advanced sheet (status has its own chip row). */
const SHEET_FILTER_KEYS = ["type", "revenue", "stage", "from", "to", "sort"] as const;
type SheetFilterKey = (typeof SHEET_FILTER_KEYS)[number];
type SheetFilters = Record<SheetFilterKey, string>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Maps page URL params (local YYYY-MM-DD dates) to the API's query string (ISO timestamps). */
function toApiParams(params: URLSearchParams): URLSearchParams {
  const api = new URLSearchParams();
  for (const key of ["q", "status", "type", "revenue", "stage", "sort", "page"]) {
    const value = params.get(key);
    if (value) api.set(key, value);
  }
  const from = params.get("from");
  const to = params.get("to");
  const fromIso = from && DATE_RE.test(from) ? localDayStartIso(from) : null;
  const toIso = to && DATE_RE.test(to) ? localDayStartIso(to, 1) : null; // inclusive end day
  if (fromIso) api.set("from", fromIso);
  if (toIso) api.set("to", toIso);
  return api;
}

export default function LeadsPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <LeadsView />
    </Suspense>
  );
}

function LeadsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const currentQ = searchParams.get("q") ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const [search, setSearch] = useState(currentQ);
  const [syncedQ, setSyncedQ] = useState(currentQ);

  // Keep the input in sync when the URL changes externally (back/forward, chips, clear).
  // Skipped when the change came from our own debounce, so typing isn't disrupted.
  if (currentQ !== syncedQ) {
    setSyncedQ(currentQ);
    if (search.trim() !== currentQ) setSearch(currentQ);
  }

  const apiParams = useMemo(() => toApiParams(new URLSearchParams(searchParams)), [searchParams]);
  const apiQuery = apiParams.toString();
  const { data, error, loading, reload } = useAdminQuery<LeadListResponse>(
    `/api/admin/leads${apiQuery ? `?${apiQuery}` : ""}`
  );

  // Bulk selection. Scoped to the current query so changing filters/pages clears it.
  const [selectMode, setSelectMode] = useState(false);
  const [selection, setSelection] = useState<{ key: string; ids: string[] }>({
    key: "",
    ids: [],
  });
  const selectedIds = selection.key === apiQuery ? selection.ids : [];
  const selectedSet = new Set(selectedIds);
  const pageIds = data?.leads.map((l) => l.id) ?? [];
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedSet.has(id));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Functional updates so rapid consecutive clicks never overwrite each other.
  function toggleSelected(id: string) {
    setSelection((prev) => {
      const ids = prev.key === apiQuery ? prev.ids : [];
      return {
        key: apiQuery,
        ids: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
      };
    });
  }

  function toggleAllOnPage() {
    setSelection((prev) => {
      const ids = prev.key === apiQuery ? prev.ids : [];
      const allSelected = pageIds.length > 0 && pageIds.every((id) => ids.includes(id));
      return { key: apiQuery, ids: allSelected ? [] : pageIds };
    });
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelection({ key: "", ids: [] });
  }

  async function deleteSelected() {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await adminFetch<{ deleted: number }>("/api/admin/leads/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ ids: selectedIds }),
      });
      const emptiedPage = data ? data.leads.every((l) => selectedSet.has(l.id)) : false;
      setConfirmOpen(false);
      exitSelectMode();
      // If we just emptied the last page, step back a page; otherwise refresh in place.
      if (emptiedPage && page > 1) updateParams({ page: String(page - 1) }, false);
      else reload();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete leads.");
    } finally {
      setDeleting(false);
    }
  }

  const updateParams = useCallback(
    (changes: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(changes)) {
        // Page 1 is the default, so keep it out of the URL.
        if (value && !(key === "page" && value === "1")) next.set(key, value);
        else next.delete(key);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Debounce search input into the URL.
  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === currentQ) return;
    const timer = setTimeout(() => updateParams({ q: trimmed || null }), 300);
    return () => clearTimeout(timer);
  }, [search, currentQ, updateParams]);

  const status = searchParams.get("status") ?? "";
  const activeSheetFilters = SHEET_FILTER_KEYS.filter(
    (k) => searchParams.get(k) && !(k === "sort" && searchParams.get(k) === "newest")
  ).length;
  const hasAnyFilter = Boolean(currentQ || status || activeSheetFilters);

  const exportParams = new URLSearchParams(apiParams);
  exportParams.delete("page");
  exportParams.delete("sort");
  const exportHref = `/api/admin/leads/export${exportParams.size ? `?${exportParams}` : ""}`;

  function clearAll() {
    setSearch("");
    router.replace(pathname, { scroll: false });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Pipeline</Eyebrow>
          <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold md:text-4xl")}>Leads</h1>
          <p className={cn(fontMono, "mt-1 h-4 text-xs text-white/40")}>
            {data
              ? `${data.total.toLocaleString("en-IN")} result${data.total === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {data && data.leads.length > 0 && (
            <Button
              variant={selectMode ? "primary" : "secondary"}
              onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
              aria-pressed={selectMode}
            >
              {selectMode ? (
                <>
                  <X className="size-4" aria-hidden /> Done
                </>
              ) : (
                <>
                  <CheckSquare className="size-4" aria-hidden /> Select
                </>
              )}
            </Button>
          )}
          <a
            href={exportHref}
            download
            className={cn(
              fontSans,
              "inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold transition-colors hover:bg-white/[0.08]"
            )}
          >
            <Download className="size-4" aria-hidden />
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">CSV</span>
          </a>
        </div>
      </div>

      {/* Search + filters */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-white/30"
              aria-hidden
            />
            <input
              type="search"
              inputMode="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, company…"
              aria-label="Search leads"
              className={cn(inputCls, "pl-11")}
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => setFiltersOpen(true)}
            className="relative h-auto shrink-0 px-3.5"
            aria-label="Filters"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            <span className="hidden sm:inline">Filters</span>
            {activeSheetFilters > 0 && (
              <span
                className={cn(
                  fontMono,
                  "absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-black"
                )}
              >
                {activeSheetFilters}
              </span>
            )}
          </Button>
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <StatusChip label="All" active={!status} onClick={() => updateParams({ status: null })} />
          {LEAD_STATUSES.map((s) => (
            <StatusChip
              key={s}
              label={STATUS_LABELS[s]}
              active={status === s}
              onClick={() => updateParams({ status: status === s ? null : s })}
            />
          ))}
          {hasAnyFilter && (
            <button
              type="button"
              onClick={clearAll}
              className={cn(
                fontMono,
                "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] text-white/45 hover:text-white"
              )}
            >
              <X className="size-3" aria-hidden /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <ListSkeleton />
      ) : data.leads.length === 0 ? (
        <EmptyState
          title={hasAnyFilter ? "No matching leads" : "No leads yet"}
          description={
            hasAnyFilter
              ? "Try a different search or clear the filters."
              : "Submissions from the contact and startup forms will appear here."
          }
          action={
            hasAnyFilter ? (
              <Button variant="secondary" onClick={clearAll}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div
          className={cn("transition-opacity", loading && "opacity-60", selectMode && "pb-24")}
          aria-busy={loading}
        >
          {/* Mobile cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {data.leads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                selectable={selectMode}
                selected={selectedSet.has(lead.id)}
                onToggle={toggleSelected}
              />
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] md:block">
            <table className={cn(fontSans, "w-full text-left text-sm")}>
              <thead className="border-b border-white/[0.08] bg-white/[0.03]">
                <tr
                  className={cn(fontMono, "text-[10px] tracking-[0.15em] text-white/40 uppercase")}
                >
                  {selectMode && (
                    <th scope="col" className="w-12 py-3 pl-4">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={allOnPageSelected}
                        aria-label="Select all on this page"
                        onClick={toggleAllOnPage}
                        className="flex"
                      >
                        <SelectBox checked={allOnPageSelected} />
                      </button>
                    </th>
                  )}
                  <th scope="col" className="px-4 py-3 font-normal">
                    Lead
                  </th>
                  <th scope="col" className="px-4 py-3 font-normal">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-normal">
                    Type
                  </th>
                  <th scope="col" className="px-4 py-3 font-normal">
                    Revenue / Stage
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-normal">
                    Submitted
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.leads.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() =>
                      selectMode ? toggleSelected(lead.id) : router.push(`/admin/leads/${lead.id}`)
                    }
                    aria-selected={selectMode ? selectedSet.has(lead.id) : undefined}
                    className={cn(
                      "cursor-pointer border-b border-white/[0.05] transition-colors last:border-0 hover:bg-white/[0.03]",
                      selectMode && selectedSet.has(lead.id) && "bg-white/[0.06]"
                    )}
                  >
                    {selectMode && (
                      <td className="w-12 py-3 pl-4">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={selectedSet.has(lead.id)}
                          aria-label={`Select ${lead.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelected(lead.id);
                          }}
                          className="flex"
                        >
                          <SelectBox checked={selectedSet.has(lead.id)} />
                        </button>
                      </td>
                    )}
                    <td className="w-full max-w-0 px-4 py-3">
                      <div className="flex items-center gap-3">
                        <LeadAvatar name={lead.name} className="size-9" />
                        <div className="min-w-0">
                          {selectMode ? (
                            <span className="block truncate font-semibold text-white">
                              {lead.name}
                            </span>
                          ) : (
                            <Link
                              href={`/admin/leads/${lead.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="block truncate font-semibold text-white hover:underline"
                            >
                              {lead.name}
                            </Link>
                          )}
                          <p className="truncate text-xs text-white/45">
                            {lead.role} · {lead.company}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <TypeBadge type={lead.type} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-white/60">
                      {lead.revenue ?? lead.stage ?? <span className="text-white/25">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-white/70" title={formatDateTime(lead.submittedAt)}>
                        {timeAgo(lead.submittedAt)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-5 flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                disabled={page <= 1 || loading}
                onClick={() => updateParams({ page: String(page - 1) }, false)}
              >
                <ChevronLeft className="size-4" aria-hidden /> Prev
              </Button>
              <span className={cn(fontMono, "text-xs text-white/45")}>
                Page {Math.min(page, data.totalPages)} of {data.totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= data.totalPages || loading}
                onClick={() => updateParams({ page: String(page + 1) }, false)}
              >
                Next <ChevronRight className="size-4" aria-hidden />
              </Button>
            </nav>
          )}
        </div>
      )}

      {selectMode && data && data.leads.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-50 px-4 md:bottom-6 md:left-64 md:px-10">
          <div className="mx-auto flex max-w-6xl items-center gap-2 rounded-2xl border border-white/10 bg-[#0b0b0b]/95 p-2 pl-4 shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md">
            <span className={cn(fontMono, "flex-1 text-xs text-white/60")} aria-live="polite">
              {selectedIds.length} selected
            </span>
            <Button variant="ghost" onClick={toggleAllOnPage}>
              {allOnPageSelected ? "Clear" : "All on page"}
            </Button>
            <Button
              variant="danger"
              disabled={selectedIds.length === 0}
              onClick={() => {
                setDeleteError("");
                setConfirmOpen(true);
              }}
            >
              <Trash2 className="size-4" aria-hidden /> Delete
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={`Delete ${selectedIds.length} lead${selectedIds.length === 1 ? "" : "s"}?`}
        description="They will be permanently removed, including their notes. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        error={deleteError}
        onConfirm={deleteSelected}
        onCancel={() => setConfirmOpen(false)}
      />

      <FilterSheet
        key={filtersOpen ? "open" : "closed"}
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        initial={
          Object.fromEntries(
            SHEET_FILTER_KEYS.map((k) => [k, searchParams.get(k) ?? ""])
          ) as SheetFilters
        }
        onApply={(values) => {
          updateParams(
            Object.fromEntries(
              SHEET_FILTER_KEYS.map((k) => [
                k,
                k === "sort" && values[k] === "newest" ? null : values[k] || null,
              ])
            )
          );
          setFiltersOpen(false);
        }}
      />
    </div>
  );
}

function StatusChip({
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

function FilterSheet({
  open,
  onClose,
  initial,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  initial: SheetFilters;
  onApply: (values: SheetFilters) => void;
}) {
  // Draft state is re-initialised each time the sheet opens (the parent changes `key`).
  const [draft, setDraft] = useState<SheetFilters>(initial);
  const set = (key: SheetFilterKey) => (value: string) => setDraft((d) => ({ ...d, [key]: value }));
  const dateError = draft.from && draft.to && draft.from > draft.to;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filters"
      footer={
        <div className="flex gap-3">
          <Button
            variant="ghost"
            className="flex-1"
            onClick={() =>
              setDraft({ type: "", revenue: "", stage: "", from: "", to: "", sort: "" })
            }
          >
            Reset
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            disabled={Boolean(dateError)}
            onClick={() => onApply(draft)}
          >
            Apply
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <SelectField
          label="Type"
          value={draft.type}
          onChange={set("type")}
          options={LEAD_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] }))}
        />
        <SelectField
          label="Revenue (enterprise)"
          value={draft.revenue}
          onChange={set("revenue")}
          options={REVENUE_OPTIONS.map((r) => ({ value: r, label: r }))}
        />
        <SelectField
          label="Stage (startup)"
          value={draft.stage}
          onChange={set("stage")}
          options={STAGE_OPTIONS.map((s) => ({ value: s, label: s }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className={cn(fontMono, "text-xs tracking-wide text-white/50")}>From</span>
            <input
              type="date"
              value={draft.from}
              max={draft.to || undefined}
              onChange={(e) => set("from")(e.target.value)}
              className={cn(inputCls, "[color-scheme:dark]")}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={cn(fontMono, "text-xs tracking-wide text-white/50")}>To</span>
            <input
              type="date"
              value={draft.to}
              min={draft.from || undefined}
              onChange={(e) => set("to")(e.target.value)}
              className={cn(inputCls, "[color-scheme:dark]")}
            />
          </label>
        </div>
        {dateError && (
          <p className={cn(fontMono, "text-xs text-red-400")} role="alert">
            &ldquo;From&rdquo; must be on or before &ldquo;To&rdquo;.
          </p>
        )}
        <SelectField
          label="Sort"
          value={draft.sort === "newest" ? "" : draft.sort}
          onChange={set("sort")}
          placeholder="Newest first"
          options={[{ value: "oldest", label: "Oldest first" }]}
        />
      </div>
    </Sheet>
  );
}

function ListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3" aria-busy="true" aria-label="Loading leads">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-20 rounded-2xl" />
      ))}
    </div>
  );
}

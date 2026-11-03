"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  type Application,
  type ApplicationListResponse,
  type JobWithCounts,
} from "@/lib/hiring/types";
import { adminFetch, useAdminQuery } from "../../../_lib/api";
import { formatDateTime, timeAgo } from "../../../_lib/format";
import { LeadAvatar, SelectBox } from "../../../_components/LeadCard";
import {
  ApplicationStatusBadge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Eyebrow,
  FilterChip,
  fontDisplay,
  fontMono,
  fontSans,
  inputCls,
  SelectField,
  Skeleton,
} from "../../../_components/ui";
import HiringTabs from "../_components/HiringTabs";

const API_KEYS = ["q", "status", "jobId", "page"] as const;

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <ApplicationsView />
    </Suspense>
  );
}

function ApplicationsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentQ = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const jobId = searchParams.get("jobId") ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  const [search, setSearch] = useState(currentQ);
  const [syncedQ, setSyncedQ] = useState(currentQ);
  if (currentQ !== syncedQ) {
    setSyncedQ(currentQ);
    if (search.trim() !== currentQ) setSearch(currentQ);
  }

  const apiParams = new URLSearchParams();
  for (const key of API_KEYS) {
    const value = searchParams.get(key);
    if (value) apiParams.set(key, value);
  }
  const apiQuery = apiParams.toString();

  const { data, error, loading, reload } = useAdminQuery<ApplicationListResponse>(
    `/api/admin/applications${apiQuery ? `?${apiQuery}` : ""}`
  );
  const { data: jobsData } = useAdminQuery<{ jobs: JobWithCounts[] }>("/api/admin/jobs");

  const updateParams = useCallback(
    (changes: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(changes)) {
        if (value && !(key === "page" && value === "1")) next.set(key, value);
        else next.delete(key);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === currentQ) return;
    const timer = setTimeout(() => updateParams({ q: trimmed || null }), 300);
    return () => clearTimeout(timer);
  }, [search, currentQ, updateParams]);

  // Bulk selection, scoped to the current query.
  const [selectMode, setSelectMode] = useState(false);
  const [selection, setSelection] = useState<{ key: string; ids: string[] }>({ key: "", ids: [] });
  const selectedIds = selection.key === apiQuery ? selection.ids : [];
  const selectedSet = new Set(selectedIds);
  const pageIds = data?.applications.map((a) => a.id) ?? [];
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedSet.has(id));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  function toggleSelected(id: string) {
    setSelection((prev) => {
      const ids = prev.key === apiQuery ? prev.ids : [];
      return { key: apiQuery, ids: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] };
    });
  }

  function toggleAllOnPage() {
    setSelection((prev) => {
      const ids = prev.key === apiQuery ? prev.ids : [];
      const all = pageIds.length > 0 && pageIds.every((id) => ids.includes(id));
      return { key: apiQuery, ids: all ? [] : pageIds };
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
      await adminFetch<{ deleted: number }>("/api/admin/applications/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ ids: selectedIds }),
      });
      const emptiedPage = data ? data.applications.every((a) => selectedSet.has(a.id)) : false;
      setConfirmOpen(false);
      exitSelectMode();
      if (emptiedPage && page > 1) updateParams({ page: String(page - 1) }, false);
      else reload();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete applications.");
    } finally {
      setDeleting(false);
    }
  }

  const hasAnyFilter = Boolean(currentQ || status || jobId);
  const exportParams = new URLSearchParams(apiParams);
  exportParams.delete("page");
  const exportHref = `/api/admin/applications/export${exportParams.size ? `?${exportParams}` : ""}`;

  function clearAll() {
    setSearch("");
    router.replace(pathname, { scroll: false });
  }

  const jobOptions = (jobsData?.jobs ?? []).map((j) => ({
    value: j.id,
    label: `${j.title}${j.status === "open" ? "" : ` (${j.status})`}`,
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Hiring</Eyebrow>
          <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold md:text-4xl")}>Applications</h1>
          <p className={cn(fontMono, "mt-1 h-4 text-xs text-white/40")}>
            {data
              ? `${data.total.toLocaleString("en-IN")} result${data.total === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {data && data.applications.length > 0 && (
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

      <HiringTabs />

      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_18rem] md:items-end">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-white/30"
              aria-hidden
            />
            <input
              type="search"
              inputMode="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, role…"
              aria-label="Search applications"
              className={cn(inputCls, "pl-11")}
            />
          </div>
          <SelectField
            label="Job"
            value={jobId}
            onChange={(v) => updateParams({ jobId: v || null })}
            options={jobOptions}
            placeholder="All jobs"
          />
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <FilterChip label="All" active={!status} onClick={() => updateParams({ status: null })} />
          {APPLICATION_STATUSES.map((s) => (
            <FilterChip
              key={s}
              label={APPLICATION_STATUS_LABELS[s]}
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

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <ListSkeleton />
      ) : data.applications.length === 0 ? (
        <EmptyState
          title={hasAnyFilter ? "No matching applications" : "No applications yet"}
          description={
            hasAnyFilter
              ? "Try a different search or clear the filters."
              : "When candidates apply on /hire, they'll show up here."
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
            {data.applications.map((a) => (
              <ApplicationCard
                key={a.id}
                application={a}
                selectable={selectMode}
                selected={selectedSet.has(a.id)}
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
                    Candidate
                  </th>
                  <th scope="col" className="px-4 py-3 font-normal">
                    Job
                  </th>
                  <th scope="col" className="px-4 py-3 font-normal">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-normal">
                    Exp.
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-normal">
                    Applied
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.applications.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() =>
                      selectMode
                        ? toggleSelected(a.id)
                        : router.push(`/admin/hiring/applications/${a.id}`)
                    }
                    aria-selected={selectMode ? selectedSet.has(a.id) : undefined}
                    className={cn(
                      "cursor-pointer border-b border-white/[0.05] transition-colors last:border-0 hover:bg-white/[0.03]",
                      selectMode && selectedSet.has(a.id) && "bg-white/[0.06]"
                    )}
                  >
                    {selectMode && (
                      <td className="w-12 py-3 pl-4">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={selectedSet.has(a.id)}
                          aria-label={`Select ${a.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelected(a.id);
                          }}
                          className="flex"
                        >
                          <SelectBox checked={selectedSet.has(a.id)} />
                        </button>
                      </td>
                    )}
                    <td className="max-w-0 px-4 py-3" style={{ width: "40%" }}>
                      <div className="flex items-center gap-3">
                        <LeadAvatar name={a.name} className="size-9" />
                        <div className="min-w-0">
                          {selectMode ? (
                            <span className="block truncate font-semibold text-white">
                              {a.name}
                            </span>
                          ) : (
                            <Link
                              href={`/admin/hiring/applications/${a.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="block truncate font-semibold text-white hover:underline"
                            >
                              {a.name}
                            </Link>
                          )}
                          <p className="truncate text-xs text-white/45">
                            {a.email}
                            {a.location && ` · ${a.location}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-0 truncate px-4 py-3 text-white/70">{a.jobTitle}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ApplicationStatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-white/60">
                      {a.experienceYears !== undefined ? (
                        `${a.experienceYears} yrs`
                      ) : (
                        <span className="text-white/25">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-white/70" title={formatDateTime(a.submittedAt)}>
                        {timeAgo(a.submittedAt)}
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

      {selectMode && data && data.applications.length > 0 && (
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
        title={`Delete ${selectedIds.length} application${selectedIds.length === 1 ? "" : "s"}?`}
        description="They will be permanently removed, including resumes and notes. This cannot be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        error={deleteError}
        onConfirm={deleteSelected}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function ApplicationCard({
  application: a,
  selectable,
  selected,
  onToggle,
}: {
  application: Application;
  selectable: boolean;
  selected: boolean;
  onToggle: (id: string) => void;
}) {
  const body = (
    <>
      <div className="flex items-start gap-3">
        {selectable ? (
          <SelectBox checked={selected} className="mt-2" />
        ) : (
          <LeadAvatar name={a.name} className="size-10" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={cn(fontSans, "truncate font-semibold")}>{a.name}</p>
            <span className={cn(fontMono, "shrink-0 text-[11px] text-white/40")}>
              {timeAgo(a.submittedAt)}
            </span>
          </div>
          <p className={cn(fontSans, "truncate text-xs text-white/45")}>{a.jobTitle}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <ApplicationStatusBadge status={a.status} />
            {a.experienceYears !== undefined && (
              <span className={cn(fontMono, "text-[11px] text-white/45")}>
                {a.experienceYears} yrs
              </span>
            )}
            <FileText className="size-3.5 text-white/30" aria-label="Has resume" />
          </div>
        </div>
      </div>
    </>
  );

  const cls = cn(
    "block w-full rounded-2xl border p-4 text-left transition-colors",
    selected
      ? "border-white/30 bg-white/[0.07]"
      : "border-white/[0.08] bg-white/[0.03] active:bg-white/[0.06]"
  );

  return selectable ? (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={() => onToggle(a.id)}
      className={cls}
    >
      {body}
    </button>
  ) : (
    <Link href={`/admin/hiring/applications/${a.id}`} className={cls}>
      {body}
    </Link>
  );
}

function ListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3" aria-busy="true" aria-label="Loading applications">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-20 rounded-2xl" />
      ))}
    </div>
  );
}

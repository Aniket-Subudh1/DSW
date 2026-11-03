"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, Briefcase, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LEAD_STATUSES,
  LEAD_TYPES,
  STATUS_LABELS,
  TYPE_LABELS,
  type LeadStats,
} from "@/lib/leads/types";
import type { HiringStats } from "@/lib/hiring/types";
import { CHANNEL_LABELS, type AnalyticsSummary } from "@/lib/analytics/types";
import { useAdminQuery } from "../_lib/api";
import { formatDuration } from "../_lib/format";
import { LeadCard } from "../_components/LeadCard";
import TrendChart from "../_components/TrendChart";
import {
  Card,
  EmptyState,
  ErrorState,
  Eyebrow,
  fontDisplay,
  fontMono,
  fontSans,
  Skeleton,
  STATUS_DOT,
} from "../_components/ui";

function statsUrl() {
  const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  return `/api/admin/stats${tz ? `?tz=${encodeURIComponent(tz)}` : ""}`;
}

export default function OverviewPage() {
  const { data, error, loading, reload } = useAdminQuery<
    LeadStats & { hiring: HiringStats | null }
  >(statsUrl());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Dashboard</Eyebrow>
          <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold md:text-4xl")}>Overview</h1>
        </div>
        <Link
          href="/admin/leads"
          className={cn(
            fontSans,
            "inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-white/90"
          )}
        >
          All leads <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <OverviewSkeleton />
      ) : (
        <div className={cn("space-y-6 transition-opacity", loading && "opacity-60")}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Total leads" value={data.total} />
            <StatTile label="Awaiting reply" value={data.byStatus.new} hint="Status: New" />
            <StatTile
              label="Last 7 days"
              value={data.thisWeek}
              delta={data.thisWeek - data.lastWeek}
            />
            <StatTile label="Won" value={data.byStatus.won} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <Card className="flex flex-col p-5 lg:col-span-3">
              <Eyebrow>Leads per day · last 30 days</Eyebrow>
              <div className="mt-4 flex-1">
                <TrendChart data={data.daily} />
              </div>
            </Card>

            <Card className="p-5 lg:col-span-2">
              <Eyebrow>Pipeline</Eyebrow>
              <ul className="mt-4 space-y-3">
                {LEAD_STATUSES.map((status) => (
                  <BreakdownRow
                    key={status}
                    label={STATUS_LABELS[status]}
                    value={data.byStatus[status]}
                    total={data.total}
                    dotClass={STATUS_DOT[status]}
                    href={`/admin/leads?status=${status}`}
                  />
                ))}
              </ul>
              <div className="mt-5 border-t border-white/[0.06] pt-4">
                <Eyebrow>By type</Eyebrow>
                <ul className="mt-3 space-y-3">
                  {LEAD_TYPES.map((type) => (
                    <BreakdownRow
                      key={type}
                      label={TYPE_LABELS[type]}
                      value={data.byType[type]}
                      total={data.total}
                      href={`/admin/leads?type=${type}`}
                    />
                  ))}
                </ul>
              </div>
            </Card>
          </div>

          <TrafficCard />
          {data.hiring && <HiringCard stats={data.hiring} />}

          <section>
            <div className="mb-3 flex items-center justify-between">
              <Eyebrow>Latest enquiries</Eyebrow>
              <Link
                href="/admin/leads"
                className={cn(fontMono, "text-[11px] text-white/40 hover:text-white")}
              >
                View all →
              </Link>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState
                title="No leads yet"
                description="New submissions from the contact and startup forms will show up here."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {data.recent.map((lead) => (
                  <LeadCard key={lead.id} lead={lead} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function TrafficCard() {
  const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  const { data } = useAdminQuery<AnalyticsSummary>(
    `/api/admin/analytics?range=7d${tz ? `&tz=${encodeURIComponent(tz)}` : ""}`
  );
  if (!data) return null;
  const top = data.sources[0];
  const items = [
    { label: "Visitors · 7 days", value: data.kpis.visitors.toLocaleString("en-IN") },
    {
      label: "Top source",
      value: top ? top.source : "—",
      sub:
        top && top.source !== CHANNEL_LABELS[top.channel] ? CHANNEL_LABELS[top.channel] : undefined,
    },
    { label: "CTA clicks", value: data.kpis.ctaClicks.toLocaleString("en-IN") },
    { label: "Avg. time on page", value: formatDuration(data.kpis.avgEngagedMs) },
  ];
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <Eyebrow className="flex items-center gap-2">
          <BarChart3 className="size-3.5" aria-hidden /> Website traffic
        </Eyebrow>
        <Link
          href="/admin/analytics"
          className={cn(fontMono, "text-[11px] text-white/40 hover:text-white")}
        >
          Full analytics →
        </Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.label}
            href="/admin/analytics"
            className="min-w-0 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors hover:border-white/15 hover:bg-white/[0.04]"
          >
            <p className={cn(fontMono, "text-[10px] tracking-[0.15em] text-white/40 uppercase")}>
              {item.label}
            </p>
            <p className={cn(fontDisplay, "mt-1 truncate text-2xl font-bold tabular-nums")}>
              {item.value}
            </p>
            {item.sub && <p className={cn(fontMono, "text-[10px] text-white/35")}>{item.sub}</p>}
          </Link>
        ))}
      </div>
    </Card>
  );
}

function HiringCard({ stats }: { stats: HiringStats }) {
  const items = [
    { label: "Open roles", value: stats.openJobs, href: "/admin/hiring" },
    {
      label: "To review",
      value: stats.newApplications,
      href: "/admin/hiring/applications?status=new",
    },
    { label: "Last 7 days", value: stats.applicationsThisWeek, href: "/admin/hiring/applications" },
    {
      label: "All applications",
      value: stats.totalApplications,
      href: "/admin/hiring/applications",
    },
  ];
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <Eyebrow className="flex items-center gap-2">
          <Briefcase className="size-3.5" aria-hidden /> Hiring
        </Eyebrow>
        <Link
          href="/admin/hiring"
          className={cn(fontMono, "text-[11px] text-white/40 hover:text-white")}
        >
          Manage →
        </Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors hover:border-white/15 hover:bg-white/[0.04]"
          >
            <p className={cn(fontMono, "text-[10px] tracking-[0.15em] text-white/40 uppercase")}>
              {item.label}
            </p>
            <p className={cn(fontDisplay, "mt-1 text-2xl font-bold tabular-nums")}>
              {item.value.toLocaleString("en-IN")}
            </p>
          </Link>
        ))}
      </div>
    </Card>
  );
}

function StatTile({
  label,
  value,
  hint,
  delta,
}: {
  label: string;
  value: number;
  hint?: string;
  delta?: number;
}) {
  return (
    <Card className="p-4 md:p-5">
      <p className={cn(fontMono, "text-[10px] tracking-[0.15em] text-white/40 uppercase")}>
        {label}
      </p>
      <p className={cn(fontDisplay, "mt-2 text-3xl font-bold tabular-nums md:text-4xl")}>
        {value.toLocaleString("en-IN")}
      </p>
      {delta !== undefined ? (
        <p
          className={cn(
            fontMono,
            "mt-1 inline-flex items-center gap-1 text-[11px]",
            delta > 0 ? "text-emerald-300" : delta < 0 ? "text-red-300" : "text-white/40"
          )}
        >
          {delta > 0 ? (
            <TrendingUp className="size-3" aria-hidden />
          ) : delta < 0 ? (
            <TrendingDown className="size-3" aria-hidden />
          ) : null}
          {delta === 0 ? "Same as" : `${delta > 0 ? "+" : ""}${delta} vs`} prior week
        </p>
      ) : hint ? (
        <p className={cn(fontMono, "mt-1 text-[11px] text-white/35")}>{hint}</p>
      ) : null}
    </Card>
  );
}

function BreakdownRow({
  label,
  value,
  total,
  dotClass,
  href,
}: {
  label: string;
  value: number;
  total: number;
  dotClass?: string;
  href: string;
}) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <li>
      <Link href={href} className="group block">
        <div className="flex items-center justify-between text-sm">
          <span
            className={cn(fontSans, "flex items-center gap-2 text-white/70 group-hover:text-white")}
          >
            {dotClass && <span className={cn("size-1.5 rounded-full", dotClass)} aria-hidden />}
            {label}
          </span>
          <span className={cn(fontMono, "text-xs text-white/60 tabular-nums")}>{value}</span>
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full rounded-full bg-white/50" style={{ width: `${pct}%` }} />
        </div>
      </Link>
    </li>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading overview">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Skeleton className="h-60 rounded-2xl lg:col-span-3" />
        <Skeleton className="h-60 rounded-2xl lg:col-span-2" />
      </div>
    </div>
  );
}

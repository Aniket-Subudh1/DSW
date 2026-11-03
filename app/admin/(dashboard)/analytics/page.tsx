"use client";

import { useState, type ReactNode } from "react";
import { Bot, Info, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  CHANNEL_LABELS,
  CTA_KIND_LABELS,
  HOME_SECTION_LABELS,
  RANGE_LABELS,
  RANGES,
  type AnalyticsSummary,
  type Channel,
  type Range,
} from "@/lib/analytics/types";
import { useAdminQuery } from "../../_lib/api";
import { formatDuration } from "../../_lib/format";
import TrendChart from "../../_components/TrendChart";
import {
  Card,
  EmptyState,
  ErrorState,
  Eyebrow,
  FilterChip,
  fontDisplay,
  fontMono,
  fontSans,
  Skeleton,
} from "../../_components/ui";

const CHANNEL_STYLES: Record<Channel, string> = {
  ai: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  search: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  social: "border-pink-400/30 bg-pink-400/10 text-pink-300",
  referral: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  campaign: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  direct: "border-white/15 bg-white/[0.04] text-white/55",
};

const nf = (n: number) => n.toLocaleString("en-IN");
const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const fmtPct = (value: number) =>
  `${value >= 10 || value === 0 ? value.toFixed(0) : value.toFixed(1)}%`;

function summaryUrl(range: Range) {
  const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  return `/api/admin/analytics?range=${range}${tz ? `&tz=${encodeURIComponent(tz)}` : ""}`;
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>("7d");
  const { data, error, loading, reload } = useAdminQuery<AnalyticsSummary>(summaryUrl(range));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Insights</Eyebrow>
          <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold md:text-4xl")}>Analytics</h1>
          <p className={cn(fontSans, "mt-1 text-xs text-white/40")}>
            Cookieless, first-party. Your own visits while signed in aren&apos;t counted.
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <FilterChip
              key={r}
              label={RANGE_LABELS[r]}
              active={range === r}
              onClick={() => setRange(r)}
            />
          ))}
        </div>
      </div>

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <PageSkeleton />
      ) : (
        <div className={cn("space-y-6 transition-opacity", loading && "opacity-60")}>
          {data.kpis.pageviews === 0 && data.previous.pageviews === 0 ? (
            <EmptyState
              title="No visits recorded yet"
              description="Data starts flowing as soon as people visit the public site. Visits from your own signed-in browser are excluded."
            />
          ) : (
            <Dashboard data={data} />
          )}
        </div>
      )}
    </div>
  );
}

function Dashboard({ data }: { data: AnalyticsSummary }) {
  const { kpis, previous } = data;
  const conversion = pct(kpis.leads, kpis.sessions);
  const prevConversion = pct(previous.leads, previous.sessions);
  const aiSources = data.sources.filter((s) => s.channel === "ai");
  const aiSessions = aiSources.reduce((n, s) => n + s.sessions, 0);

  return (
    <>
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Visitors"
          value={kpis.visitors}
          prev={previous.visitors}
          hint="Unique per day"
        />
        <Kpi label="Sessions" value={kpis.sessions} prev={previous.sessions} />
        <Kpi label="Page views" value={kpis.pageviews} prev={previous.pageviews} />
        <Kpi
          label="Avg. time on page"
          value={kpis.avgEngagedMs}
          prev={previous.avgEngagedMs}
          format={formatDuration}
        />
        <Kpi
          label="CTA clicks"
          value={kpis.ctaClicks}
          prev={previous.ctaClicks}
          hint="Contact, call, email…"
        />
        <Kpi
          label="Leads"
          value={kpis.leads}
          prev={previous.leads}
          hint="Contact + startup forms"
        />
        <Kpi
          label="Lead conversion"
          value={conversion}
          prev={prevConversion}
          format={fmtPct}
          hint="Leads ÷ sessions"
        />
        <Kpi label="Job applications" value={kpis.applications} prev={previous.applications} />
      </div>

      {/* Trend + funnel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="flex flex-col p-5 lg:col-span-3">
          <Eyebrow>Visitors per day</Eyebrow>
          <div className="mt-4 flex-1">
            <TrendChart data={data.daily} unit="visitor" />
          </div>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <Eyebrow>Conversion funnel · sessions</Eyebrow>
          <ul className="mt-4 space-y-3">
            {[
              ["Visited the site", data.funnel.sessions],
              ["Opened contact / startup page", data.funnel.viewedContact],
              ["Clicked a call-to-action", data.funnel.clickedCta],
              ["Submitted a lead", data.funnel.submittedLead],
            ].map(([label, value], i) => (
              <Bar
                key={label as string}
                label={`${i + 1}. ${label}`}
                value={value as number}
                total={data.funnel.sessions}
                showPct={i > 0}
              />
            ))}
          </ul>
        </Card>
      </div>

      {/* Sources */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
          <Eyebrow>Where visitors come from</Eyebrow>
          {aiSessions > 0 && (
            <span
              className={cn(
                fontMono,
                "inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-400/10 px-2.5 py-0.5 text-[11px] text-violet-300"
              )}
            >
              <Bot className="size-3.5" aria-hidden /> AI assistants: {nf(aiSessions)} sessions (
              {fmtPct(pct(aiSessions, kpis.sessions))})
            </span>
          )}
        </div>
        {data.sources.length === 0 ? (
          <p className={cn(fontSans, "px-5 py-6 text-sm text-white/45")}>
            No visits in this period.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className={cn(fontSans, "w-full min-w-[36rem] text-left text-sm")}>
              <thead className="border-y border-white/[0.06] bg-white/[0.02]">
                <tr
                  className={cn(fontMono, "text-[10px] tracking-[0.15em] text-white/40 uppercase")}
                >
                  <th scope="col" className="px-5 py-2.5 font-normal">
                    Source
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-normal">
                    Sessions
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-normal">
                    Share
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-normal">
                    CTA clicks
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-normal">
                    Leads
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-normal">
                    Conv.
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.sources.map((s) => (
                  <tr
                    key={`${s.source}-${s.channel}`}
                    className="border-b border-white/[0.04] last:border-0"
                  >
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium text-white">{s.source}</span>
                        <ChannelBadge channel={s.channel} />
                      </div>
                    </td>
                    <Num>{nf(s.sessions)}</Num>
                    <Num muted>{fmtPct(pct(s.sessions, kpis.sessions))}</Num>
                    <Num>{nf(s.ctaClicks)}</Num>
                    <Num strong={s.leads > 0}>{nf(s.leads)}</Num>
                    <td className="px-5 py-2.5 text-right text-white/70 tabular-nums">
                      {s.leads ? fmtPct(pct(s.leads, s.sessions)) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Home page drop-off */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <Eyebrow>Home page · how far people get</Eyebrow>
            <span className={cn(fontMono, "text-[11px] text-white/35")}>
              {nf(data.homeViews)} views
            </span>
          </div>
          {data.homeViews === 0 ? (
            <p className={cn(fontSans, "mt-4 text-sm text-white/45")}>No home page views yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.sections.map((s) => (
                <Bar
                  key={s.section}
                  label={HOME_SECTION_LABELS[s.section]}
                  value={s.views}
                  total={data.homeViews}
                  showPct
                />
              ))}
            </ul>
          )}
          <Note>A section counts once at least 40% of it has been on screen.</Note>
        </Card>

        {/* CTA clicks */}
        <Card className="p-5">
          <Eyebrow>Call-to-action clicks</Eyebrow>
          {data.ctas.length === 0 ? (
            <p className={cn(fontSans, "mt-4 text-sm text-white/45")}>
              No CTA clicks in this period.
            </p>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.ctaByKind.map((k) => (
                  <span
                    key={k.kind}
                    className={cn(
                      fontMono,
                      "rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/70"
                    )}
                  >
                    {CTA_KIND_LABELS[k.kind]} · <span className="text-white">{nf(k.clicks)}</span>
                  </span>
                ))}
              </div>
              <ul className="mt-4 divide-y divide-white/[0.05]">
                {data.ctas.slice(0, 10).map((c, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className={cn(fontSans, "truncate text-sm text-white")}>
                        {c.label || CTA_KIND_LABELS[c.kind]}
                      </p>
                      <p className={cn(fontMono, "truncate text-[11px] text-white/40")}>
                        {c.path}
                        {c.section && ` · ${c.section}`} · {CTA_KIND_LABELS[c.kind]}
                      </p>
                    </div>
                    <span className={cn(fontDisplay, "shrink-0 text-lg font-bold tabular-nums")}>
                      {nf(c.clicks)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      {/* Pages */}
      <Card className="overflow-hidden">
        <div className="px-5 pt-5">
          <Eyebrow>Pages</Eyebrow>
        </div>
        {data.pages.length === 0 ? (
          <p className={cn(fontSans, "px-5 py-6 text-sm text-white/45")}>No page views yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className={cn(fontSans, "w-full min-w-[36rem] text-left text-sm")}>
              <thead className="border-y border-white/[0.06] bg-white/[0.02]">
                <tr
                  className={cn(fontMono, "text-[10px] tracking-[0.15em] text-white/40 uppercase")}
                >
                  <th scope="col" className="px-5 py-2.5 font-normal">
                    Page
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-normal">
                    Views
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-normal">
                    Avg. time
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-normal">
                    Avg. scroll
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-normal">
                    Reached bottom
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.pages.map((p) => (
                  <tr key={p.path} className="border-b border-white/[0.04] last:border-0">
                    <td
                      className={cn(
                        fontMono,
                        "max-w-[16rem] truncate px-5 py-2.5 text-xs text-white"
                      )}
                    >
                      {p.path}
                    </td>
                    <Num>{nf(p.views)}</Num>
                    <Num muted>{formatDuration(p.avgEngagedMs)}</Num>
                    <Num muted>{p.avgScroll ? `${p.avgScroll}%` : "—"}</Num>
                    <td className="px-5 py-2.5 text-right text-white/70 tabular-nums">
                      {fmtPct(p.reachedBottom * 100)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Devices + countries */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-5">
          <Eyebrow>Devices · sessions</Eyebrow>
          <ul className="mt-4 space-y-3">
            {data.devices.map((d) => (
              <Bar
                key={d.device}
                label={d.device[0].toUpperCase() + d.device.slice(1)}
                value={d.sessions}
                total={kpis.sessions}
                showPct
              />
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <Eyebrow>Countries · sessions</Eyebrow>
          {data.countries.length === 0 ? (
            <p className={cn(fontSans, "mt-4 text-sm text-white/45")}>No data yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.countries.map((c) => (
                <Bar
                  key={c.country}
                  label={countryName(c.country)}
                  value={c.sessions}
                  total={kpis.sessions}
                  showPct
                />
              ))}
            </ul>
          )}
          <Note>Country comes from the hosting provider; local development shows “Unknown”.</Note>
        </Card>
      </div>
    </>
  );
}

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

function countryName(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return code;
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

function Kpi({
  label,
  value,
  prev,
  hint,
  format = nf,
}: {
  label: string;
  value: number;
  prev: number;
  hint?: string;
  format?: (n: number) => string;
}) {
  const change = prev > 0 ? ((value - prev) / prev) * 100 : null;
  return (
    <Card className="p-4 md:p-5">
      <p className={cn(fontMono, "text-[10px] tracking-[0.15em] text-white/40 uppercase")}>
        {label}
      </p>
      <p className={cn(fontDisplay, "mt-2 text-2xl font-bold tabular-nums md:text-3xl")}>
        {format(value)}
      </p>
      <p
        className={cn(
          fontMono,
          "mt-1 inline-flex items-center gap-1 text-[11px]",
          change === null || Math.abs(change) < 0.5
            ? "text-white/35"
            : change > 0
              ? "text-emerald-300"
              : "text-red-300"
        )}
      >
        {change !== null && change >= 0.5 && <TrendingUp className="size-3" aria-hidden />}
        {change !== null && change <= -0.5 && <TrendingDown className="size-3" aria-hidden />}
        {change === null
          ? (hint ?? "No earlier data")
          : `${change > 0 ? "+" : ""}${change.toFixed(0)}% vs previous`}
      </p>
    </Card>
  );
}

function Bar({
  label,
  value,
  total,
  showPct,
}: {
  label: string;
  value: number;
  total: number;
  showPct?: boolean;
}) {
  const p = Math.min(100, pct(value, total));
  return (
    <li>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className={cn(fontSans, "truncate text-white/70")}>{label}</span>
        <span className={cn(fontMono, "shrink-0 text-xs text-white/60 tabular-nums")}>
          {nf(value)}
          {showPct && <span className="ml-1.5 text-white/35">{fmtPct(p)}</span>}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full bg-white/50" style={{ width: `${p}%` }} />
      </div>
    </li>
  );
}

function ChannelBadge({ channel }: { channel: Channel }) {
  return (
    <span
      className={cn(
        fontMono,
        "shrink-0 rounded-full border px-2 py-0.5 text-[10px] tracking-wide whitespace-nowrap",
        CHANNEL_STYLES[channel]
      )}
    >
      {CHANNEL_LABELS[channel]}
    </span>
  );
}

function Num({
  children,
  muted,
  strong,
}: {
  children: ReactNode;
  muted?: boolean;
  strong?: boolean;
}) {
  return (
    <td
      className={cn(
        "px-3 py-2.5 text-right tabular-nums",
        strong ? "font-semibold text-emerald-300" : muted ? "text-white/50" : "text-white/80"
      )}
    >
      {children}
    </td>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className={cn(fontSans, "mt-4 flex items-start gap-1.5 text-[11px] text-white/35")}>
      <Info className="mt-px size-3 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading analytics">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Skeleton className="h-64 rounded-2xl lg:col-span-3" />
        <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

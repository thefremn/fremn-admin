"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusTag } from "@/components/ui/status-tag";
import { humanizeStatus, statusTone, toneClass } from "@/lib/status-tone";
import { DEMO_STATUS_LABELS, REQUEST_STATUS_LABELS } from "@/lib/db/statuses";
import type { DashboardTab } from "@/lib/dashboard-tabs";
import type { AreaSummary, OverviewArea, OverviewData } from "@/lib/db/overview";
import { EarningsChart, type EarningsBar, type EarningsPeriod } from "@/components/earnings-chart";

const TREND_DAYS = 14;

const AREA_META: Record<OverviewArea, { label: string; tab: DashboardTab; labels?: Record<string, string> }> = {
  requests: { label: "Form submissions", tab: "form-submissions", labels: REQUEST_STATUS_LABELS },
  demos: { label: "Demos created", tab: "demos-created", labels: DEMO_STATUS_LABELS },
  solvia: { label: "Solvia requests", tab: "solvia-requests", labels: REQUEST_STATUS_LABELS },
  blog: { label: "Blog posts", tab: "blog-posts" },
};

function statusLabel(area: OverviewArea, status: string) {
  return AREA_META[area].labels?.[status] ?? humanizeStatus(status);
}

/* ------------------------------------------------------------------ */
/*  Activity periods for EarningsChart (bucketed in local time)        */
/* ------------------------------------------------------------------ */

const DAY_MS = 24 * 60 * 60 * 1000;
const COUNT_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

function buildPeriods(dates: string[]): EarningsPeriod[] {
  const times = dates.map((d) => new Date(d).getTime());
  const count = (from: Date, to: Date) => {
    const a = from.getTime();
    const b = to.getTime();
    return times.filter((t) => t >= a && t < b).length;
  };

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  // Last 14 days, one bar per day.
  const days: EarningsBar[] = [];
  for (let i = TREND_DAYS - 1; i >= 0; i--) {
    const from = new Date(y, m, d - i);
    const to = new Date(y, m, d - i + 1);
    days.push({
      key: `d-${from.toDateString()}`,
      label: String(from.getDate()),
      title: from.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
      value: count(from, to),
    });
  }
  const daysStart = new Date(y, m, d - (TREND_DAYS - 1));

  // Last 12 weeks, Monday to Sunday.
  const WEEKS = 12;
  const monday = new Date(y, m, d - ((now.getDay() + 6) % 7));
  const weeks: EarningsBar[] = [];
  for (let i = WEEKS - 1; i >= 0; i--) {
    const from = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7 * i);
    const to = new Date(from.getTime() + 7 * DAY_MS);
    const label = from.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    weeks.push({ key: `w-${from.toDateString()}`, label, title: `Week of ${label}`, value: count(from, to) });
  }
  const weeksStart = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7 * (WEEKS - 1));

  // Last 6 months.
  const MONTHS = 6;
  const months: EarningsBar[] = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    const from = new Date(y, m - i, 1);
    const to = new Date(y, m - i + 1, 1);
    months.push({
      key: `m-${from.getFullYear()}-${from.getMonth()}`,
      label: from.toLocaleDateString("en-GB", { month: "short" }),
      title: from.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
      value: count(from, to),
    });
  }
  const monthsStart = new Date(y, m - (MONTHS - 1), 1);

  return [
    {
      id: "14d",
      label: "14D",
      bars: days,
      previous: count(new Date(daysStart.getTime() - TREND_DAYS * DAY_MS), daysStart),
      comparison: "vs the 14 days before",
    },
    {
      id: "12w",
      label: "12W",
      bars: weeks,
      previous: count(new Date(weeksStart.getTime() - WEEKS * 7 * DAY_MS), weeksStart),
      comparison: "vs the 12 weeks before",
    },
    {
      id: "6m",
      label: "6M",
      bars: months,
      previous: count(new Date(y, m - (MONTHS - 1) - MONTHS, 1), monthsStart),
      comparison: "vs the 6 months before",
    },
  ];
}

function inLastDays(dates: string[], days: number) {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)).getTime();
  return dates.filter((iso) => new Date(iso).getTime() >= from).length;
}

function ActivityChart({ title, dates }: { title: string; dates: string[] }) {
  const periods = React.useMemo(() => buildPeriods(dates), [dates]);
  return (
    <div className="chart-theme">
      <EarningsChart
        title={title}
        periods={periods}
        defaultValue="14d"
        format={COUNT_FORMAT}
        locales="en-IN"
      />
    </div>
  );
}

function relativeTime(iso: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function countOf(summary: AreaSummary, status: string) {
  return summary.byStatus.find((s) => s.status === status)?.count ?? 0;
}

/* ------------------------------------------------------------------ */
/*  Stat tile                                                          */
/* ------------------------------------------------------------------ */

function StatTile({
  label,
  value,
  note,
  onOpen,
}: {
  label: string;
  value: number;
  note: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex flex-col gap-3 rounded-xl border border-hairline bg-canvas p-5 text-left transition-colors hover:border-ink-subtle focus-ring-accent"
    >
      <div className="flex items-center justify-between">
        <span className="font-sans tabular-nums text-[11px] uppercase leading-4 tracking-[1.2px] text-ink-eyebrow">
          {label}
        </span>
        <ArrowRight
          size={14}
          className="shrink-0 text-ink-subtle opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        />
      </div>
      <div>
        <p className="font-sans text-[40px] font-[600] leading-[44px] tracking-[-1.5px] text-ink-soft">
          {value.toLocaleString("en-IN")}
        </p>
        <p className="mt-1 font-sans text-[14px] font-[350] leading-5 text-ink-muted">{note}</p>
      </div>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Pipeline — thin segmented bar + legend with counts                 */
/* ------------------------------------------------------------------ */

function PipelineRow({
  area,
  summary,
  onOpen,
}: {
  area: OverviewArea;
  summary: AreaSummary;
  onOpen: () => void;
}) {
  const parts = summary.byStatus.filter((s) => s.count > 0);
  const sum = parts.reduce((n, p) => n + p.count, 0);
  const pct = (n: number) => (sum ? Math.round((n / sum) * 100) : 0);
  const description = parts
    .map((p) => `${statusLabel(area, p.status)} ${p.count} (${pct(p.count)}%)`)
    .join(", ");

  return (
    <div className="py-5 border-b border-hairline last:border-b-0">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <button
          type="button"
          onClick={onOpen}
          className="font-sans text-[15px] font-[400] text-ink-soft hover:underline underline-offset-4 focus-ring-accent rounded-sm"
        >
          {AREA_META[area].label}
        </button>
        <span className="font-sans tabular-nums text-[13px] tabular-nums text-ink-muted">{summary.total}</span>
      </div>

      {sum === 0 ? (
        <>
          <div className="h-2 rounded-full bg-surface-toggle" />
          <p className="mt-2.5 font-sans text-[13px] text-ink-subtle">Nothing here yet.</p>
        </>
      ) : (
        <>
          <div
            role="img"
            aria-label={`${AREA_META[area].label} by status: ${description}`}
            className="flex h-2 gap-[2px]"
          >
            {parts.map((p) => (
              <div
                key={p.status}
                title={`${statusLabel(area, p.status)}: ${p.count} (${pct(p.count)}%)`}
                className={cn("tone-dot h-full rounded-full", toneClass(statusTone(p.status)))}
                style={{ flexGrow: p.count, flexBasis: 0, minWidth: 4 }}
              />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
            {parts.map((p) => (
              <li key={p.status} className="flex items-center gap-1.5 font-sans text-[13px] text-ink-muted">
                <span
                  aria-hidden
                  className={cn("tone-dot size-2 shrink-0 rounded-full", toneClass(statusTone(p.status)))}
                />
                {statusLabel(area, p.status)}
                <span className="font-sans tabular-nums tabular-nums text-ink-soft">{p.count}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section wrapper                                                    */
/* ------------------------------------------------------------------ */

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-hairline bg-canvas p-6", className)}>
      <h2 className="font-sans text-[22px] font-[600] leading-7 tracking-[-0.4px] text-ink-soft">{title}</h2>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading state                                                      */
/* ------------------------------------------------------------------ */

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading overview">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[150px] rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[330px] rounded-[22px]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Skeleton className="h-[360px] rounded-xl lg:col-span-3" />
        <Skeleton className="h-[360px] rounded-xl lg:col-span-2" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Overview                                                           */
/* ------------------------------------------------------------------ */

async function fetchOverview(): Promise<OverviewData> {
  const res = await fetch("/api/overview", { cache: "no-store" });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error ?? "Failed to load overview");
  return body as OverviewData;
}

export function Overview() {
  const router = useRouter();
  const [data, setData] = React.useState<OverviewData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    fetchOverview()
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Failed to load overview";
        setError(message);
        toast.error(message);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const openTab = (tab: DashboardTab) => router.replace(`/dashboard?tab=${tab}`, { scroll: false });

  if (error && !data) {
    return (
      <div role="alert" className="flex items-center gap-3 border border-hairline p-4 font-sans text-sm text-ink">
        <p className="flex-1">{error}</p>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-flex items-center gap-1.5 text-ink-inactive underline underline-offset-4 hover:text-ink"
        >
          <RotateCw size={14} className="shrink-0" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return <OverviewSkeleton />;

  const { requests, demos, solvia, blog } = data;
  const newRequests = countOf(requests, "new");
  const newDemos = countOf(demos, "new");
  const newSolvia = countOf(solvia, "new");
  const drafts = countOf(blog, "draft");

  const attention = [
    { n: newRequests, text: `new form submission${newRequests === 1 ? "" : "s"}`, tab: "form-submissions" as const },
    { n: newDemos, text: `new demo${newDemos === 1 ? "" : "s"} to contact`, tab: "demos-created" as const },
    { n: newSolvia, text: `Solvia request${newSolvia === 1 ? "" : "s"} awaiting reply`, tab: "solvia-requests" as const },
    { n: drafts, text: `draft post${drafts === 1 ? "" : "s"}`, tab: "blog-posts" as const },
  ].filter((a) => a.n > 0);

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-6 pt-4">
      {/* Heading + what needs attention */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-sans tabular-nums text-[11px] uppercase tracking-[1.2px] text-ink-eyebrow">{today}</p>
          <h1 className="mt-1 font-sans text-[32px] font-[600] leading-[38px] tracking-[-1px] text-ink-soft">
            Overview
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {attention.length === 0 ? (
            <StatusTag tone="green">All caught up</StatusTag>
          ) : (
            attention.map((a) => (
              <button
                key={a.tab}
                type="button"
                onClick={() => openTab(a.tab)}
                className="tone-pill tone-blue inline-flex items-center gap-1.5 rounded-full h-8 px-3 font-sans text-[13px] transition-[filter] hover:brightness-[0.97] focus-ring-accent"
              >
                <span className="font-sans tabular-nums tabular-nums font-[500]">{a.n}</span>
                {a.text}
                <ArrowRight size={13} className="shrink-0 opacity-70" />
              </button>
            ))
          )}
        </div>
      </div>

      {/* Tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Form submissions"
          value={requests.total}
          note={`${newRequests} new · ${inLastDays(requests.dates, TREND_DAYS)} in ${TREND_DAYS} days`}
          onOpen={() => openTab("form-submissions")}
        />
        <StatTile
          label="Demos created"
          value={demos.total}
          note={`${countOf(demos, "converted")} converted · ${inLastDays(demos.dates, TREND_DAYS)} in ${TREND_DAYS} days`}
          onOpen={() => openTab("demos-created")}
        />
        <StatTile
          label="Solvia requests"
          value={solvia.total}
          note={`${newSolvia} awaiting reply · ${inLastDays(solvia.dates, TREND_DAYS)} in ${TREND_DAYS} days`}
          onOpen={() => openTab("solvia-requests")}
        />
        <StatTile
          label="Blog posts"
          value={blog.total}
          note={`${countOf(blog, "published")} published · ${drafts} draft${drafts === 1 ? "" : "s"}`}
          onOpen={() => openTab("blog-posts")}
        />
      </div>

      {/* Activity over time */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ActivityChart title="Form submissions received" dates={requests.dates} />
        <ActivityChart title="Demos created" dates={demos.dates} />
        <ActivityChart title="Solvia requests received" dates={solvia.dates} />
        <ActivityChart title="Blog posts created" dates={blog.dates} />
      </div>

      {/* Pipeline + recent activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Section title="Pipeline by status" className="lg:col-span-3">
          <div className="mt-2">
            <PipelineRow area="requests" summary={requests} onOpen={() => openTab("form-submissions")} />
            <PipelineRow area="demos" summary={demos} onOpen={() => openTab("demos-created")} />
            <PipelineRow area="solvia" summary={solvia} onOpen={() => openTab("solvia-requests")} />
            <PipelineRow area="blog" summary={blog} onOpen={() => openTab("blog-posts")} />
          </div>
        </Section>

        <Section title="Recent activity" className="lg:col-span-2">
          {data.recent.length === 0 ? (
            <p className="mt-4 font-sans text-[14px] text-ink-subtle">No activity yet.</p>
          ) : (
            <ul className="mt-3">
              {data.recent.map((item) => (
                <li key={`${item.area}-${item.id}`} className="border-b border-hairline last:border-b-0">
                  <button
                    type="button"
                    onClick={() =>
                      item.area === "blog"
                        ? router.push(`/dashboard/blog/${item.id}`)
                        : openTab(AREA_META[item.area].tab)
                    }
                    className="flex w-full items-center gap-3 py-3 text-left rounded-sm hover:bg-surface-track focus-ring-accent"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-sans tabular-nums text-[11px] uppercase tracking-[1px] text-ink-eyebrow">
                        {AREA_META[item.area].label}
                      </p>
                      <p className="truncate font-sans text-[15px] font-[350] text-ink-soft">{item.title}</p>
                      {item.subtitle && (
                        <p className="truncate font-sans text-[13px] text-ink-muted">{item.subtitle}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusTag status={item.status}>{statusLabel(item.area, item.status)}</StatusTag>
                      <span className="font-sans tabular-nums text-[12px] text-ink-subtle">{relativeTime(item.created_at)}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

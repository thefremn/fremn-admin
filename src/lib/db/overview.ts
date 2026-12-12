import { createAdminClient } from "@/lib/supabase/server";
import { countRows, type Table } from "@/lib/db/stats";
import { DEMO_STATUSES, REQUEST_STATUSES } from "@/lib/db/statuses";

const supabaseAdmin = createAdminClient();

/** How far back activity dates are loaded: enough for 6 months plus the 6 before, by local month. */
const HISTORY_DAYS = 400;
const RECENT_PER_AREA = 6;
const RECENT_TOTAL = 8;

export type OverviewArea = "requests" | "demos" | "solvia" | "blog";

export interface AreaSummary {
  total: number;
  /** Count per status, in pipeline order. */
  byStatus: Array<{ status: string; count: number }>;
  /** created_at of rows from the last ~13 months; bucketed client-side in local time. */
  dates: string[];
}

export interface RecentItem {
  area: OverviewArea;
  id: string | number;
  title: string;
  subtitle: string | null;
  status: string;
  created_at: string;
}

export interface OverviewData {
  generatedAt: string;
  requests: AreaSummary;
  demos: AreaSummary;
  solvia: AreaSummary;
  blog: AreaSummary;
  recent: RecentItem[];
}

async function statusBreakdown(table: Table, statuses: readonly string[]) {
  const counts = await Promise.all(
    statuses.map((status) => countRows(table, { column: "status", op: "eq", value: status })),
  );
  return statuses.map((status, i) => ({ status, count: counts[i] }));
}

async function datesSince(table: Table, since: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select("created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .limit(10000);
  if (error) throw new Error(`${table}: ${error.message}`);
  return (data ?? []).map((r: { created_at: string }) => r.created_at);
}

async function latest<T>(table: Table, columns: string): Promise<T[]> {
  const { data, error } = await supabaseAdmin
    .from(table)
    .select(columns)
    .order("created_at", { ascending: false })
    .limit(RECENT_PER_AREA);
  if (error) throw new Error(`${table}: ${error.message}`);
  return (data ?? []) as T[];
}

export async function getOverview(): Promise<OverviewData> {
  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const [
    requestsTotal, requestsByStatus, requestsDates, requestsLatest,
    demosTotal, demosByStatus, demosDates, demosLatest,
    solviaTotal, solviaByStatus, solviaDates, solviaLatest,
    blogTotal, blogPublished, blogDates, blogLatest,
  ] = await Promise.all([
    countRows("requests"),
    statusBreakdown("requests", REQUEST_STATUSES),
    datesSince("requests", since),
    latest<{ id: number; clinic_name: string; contact_name: string | null; status: string; created_at: string }>(
      "requests", "id, clinic_name, contact_name, status, created_at"),

    countRows("demo_leads"),
    statusBreakdown("demo_leads", DEMO_STATUSES),
    datesSince("demo_leads", since),
    latest<{ id: string; clinic_name: string; doctor_name: string | null; status: string; created_at: string }>(
      "demo_leads", "id, clinic_name, doctor_name, status, created_at"),

    countRows("solvia_requests"),
    statusBreakdown("solvia_requests", REQUEST_STATUSES),
    datesSince("solvia_requests", since),
    latest<{ id: string; name: string; organization: string | null; status: string; created_at: string }>(
      "solvia_requests", "id, name, organization, status, created_at"),

    countRows("blog_posts"),
    countRows("blog_posts", { column: "published", op: "eq", value: true }),
    datesSince("blog_posts", since),
    latest<{ id: number; title: string; author_name: string | null; published: boolean; created_at: string }>(
      "blog_posts", "id, title, author_name, published, created_at"),
  ]);

  const recent: RecentItem[] = [
    ...requestsLatest.map((r) => ({
      area: "requests" as const, id: r.id, title: r.clinic_name, subtitle: r.contact_name, status: r.status, created_at: r.created_at,
    })),
    ...demosLatest.map((r) => ({
      area: "demos" as const, id: r.id, title: r.clinic_name, subtitle: r.doctor_name, status: r.status, created_at: r.created_at,
    })),
    ...solviaLatest.map((r) => ({
      area: "solvia" as const, id: r.id, title: r.name, subtitle: r.organization, status: r.status, created_at: r.created_at,
    })),
    ...blogLatest.map((r) => ({
      area: "blog" as const, id: r.id, title: r.title, subtitle: r.author_name,
      status: r.published ? "published" : "draft", created_at: r.created_at,
    })),
  ]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, RECENT_TOTAL);

  return {
    generatedAt: new Date().toISOString(),
    requests: { total: requestsTotal, byStatus: requestsByStatus, dates: requestsDates },
    demos: { total: demosTotal, byStatus: demosByStatus, dates: demosDates },
    solvia: { total: solviaTotal, byStatus: solviaByStatus, dates: solviaDates },
    blog: {
      total: blogTotal,
      byStatus: [
        { status: "published", count: blogPublished },
        { status: "draft", count: blogTotal - blogPublished },
      ],
      dates: blogDates,
    },
    recent,
  };
}

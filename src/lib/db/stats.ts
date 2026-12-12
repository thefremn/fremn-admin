import { createAdminClient } from "@/lib/supabase/server";

const supabaseAdmin = createAdminClient();

export interface DashboardStats {
  requests: { total: number; last24h: number };
  demos: { total: number; last7d: number };
  solvia: { total: number; awaitingReply: number };
  blog: { total: number; published: number; drafts: number };
}

export type Table = "requests" | "demo_leads" | "solvia_requests" | "blog_posts";
type Filter = { column: string; op: "eq" | "gte"; value: string | boolean };

export async function countRows(table: Table, filter?: Filter): Promise<number> {
  let query = supabaseAdmin.from(table).select("*", { count: "exact", head: true });
  if (filter) {
    query = filter.op === "eq"
      ? query.eq(filter.column, filter.value)
      : query.gte(filter.column, filter.value);
  }
  const { count, error } = await query;
  if (error) throw new Error(`${table}: ${error.message}`);
  return count ?? 0;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [
    requestsTotal,
    requestsLast24h,
    demosTotal,
    demosLast7d,
    solviaTotal,
    solviaNew,
    blogTotal,
    blogPublished,
  ] = await Promise.all([
    countRows("requests"),
    countRows("requests", { column: "created_at", op: "gte", value: dayAgo }),
    countRows("demo_leads"),
    countRows("demo_leads", { column: "created_at", op: "gte", value: weekAgo }),
    countRows("solvia_requests"),
    countRows("solvia_requests", { column: "status", op: "eq", value: "new" }),
    countRows("blog_posts"),
    countRows("blog_posts", { column: "published", op: "eq", value: true }),
  ]);

  return {
    requests: { total: requestsTotal, last24h: requestsLast24h },
    demos: { total: demosTotal, last7d: demosLast7d },
    solvia: { total: solviaTotal, awaitingReply: solviaNew },
    blog: { total: blogTotal, published: blogPublished, drafts: blogTotal - blogPublished },
  };
}

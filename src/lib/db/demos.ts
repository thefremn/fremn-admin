import { createAdminClient } from "@/lib/supabase/server";
import { DEMO_STATUSES, type DemoStatus } from "@/lib/db/statuses";
import type { DemoLead } from "@/lib/db/types";

const supabaseAdmin = createAdminClient();

export interface ListDemosResult {
  rows: DemoLead[];
  total: number;
}

export interface ListDemosInput {
  status?: DemoStatus | null;
  search?: string | null;
  page?: number;
  /** created_at >= fromIso */
  fromIso?: string;
  /** created_at < toIso */
  toIso?: string;
  pageSize?: number;
}

function isDemoStatus(value: unknown): value is DemoStatus {
  return typeof value === "string" && DEMO_STATUSES.includes(value as DemoStatus);
}

export async function listDemos({
  status,
  search,
  page = 1,
  fromIso,
  toIso,
  pageSize = 50,
}: ListDemosInput): Promise<ListDemosResult> {
  const pageNumber = Math.max(1, page);
  const size = Math.max(1, pageSize);
  const from = (pageNumber - 1) * size;
  const to = from + size - 1;

  let query = supabaseAdmin
    .from("demo_leads")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (status && isDemoStatus(status)) {
    query = query.eq("status", status);
  }

  if (fromIso) query = query.gte("created_at", fromIso);
  if (toIso) query = query.lt("created_at", toIso);

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `clinic_name.ilike.${term},doctor_name.ilike.${term},location_city.ilike.${term},phone.ilike.${term}`,
    );
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return {
    rows: (data ?? []).map(mapDemoRow),
    total: count ?? 0,
  };
}

export async function countDemosByStatus(): Promise<{
  total: number;
} & Record<DemoStatus, number>> {
  const counts: Record<DemoStatus, number> = {} as Record<DemoStatus, number>;

  for (const status of DEMO_STATUSES) {
    const { count, error } = await supabaseAdmin
      .from("demo_leads")
      .select("*", { count: "exact", head: true })
      .eq("status", status);

    if (error) {
      throw new Error(error.message);
    }

    counts[status] = count ?? 0;
  }

  // Total from the table itself (accurate even if rows have unexpected statuses)
  const { count: totalCount, error: totalError } = await supabaseAdmin
    .from("demo_leads")
    .select("*", { count: "exact", head: true });

  if (totalError) {
    throw new Error(totalError.message);
  }

  return {
    ...counts,
    total: totalCount ?? 0,
  };
}

export async function updateDemoStatus(
  id: string,
  status: unknown,
): Promise<DemoLead> {
  if (!isDemoStatus(status)) {
    throw new Error("Invalid status");
  }

  const { data, error } = await supabaseAdmin
    .from("demo_leads")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapDemoRow(data);
}

export async function deleteDemo(id: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("demo_leads")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

function mapDemoRow(row: unknown): DemoLead {
  const r = row as Record<string, unknown>;
  return {
    id: String(r.id),
    doctor_name: String(r.doctor_name ?? ""),
    clinic_name: String(r.clinic_name ?? ""),
    location_city: String(r.location_city ?? ""),
    phone: String(r.phone ?? ""),
    consent: !!r.consent,
    status: isDemoStatus(r.status) ? r.status : "new",
    created_at: String(r.created_at ?? ""),
    updated_at: String(r.updated_at ?? ""),
  };
}

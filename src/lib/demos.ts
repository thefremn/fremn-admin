import { createAdminClient } from "@/lib/supabase/server";

const supabaseAdmin = createAdminClient();

export const DEMO_STATUSES = [
  "new",
  "contacted",
  "demo_scheduled",
  "demo_done",
  "converted",
  "lost",
] as const;

export type DemoStatus = (typeof DEMO_STATUSES)[number];

export interface DemoLead {
  id: number;
  doctor_name: string;
  clinic_name: string;
  location_city: string;
  phone: string;
  consent: boolean;
  status: DemoStatus;
  created_at: string;
  updated_at: string;
}

const PAGE_SIZE = 50;

function isDemoStatus(value: unknown): value is DemoStatus {
  return typeof value === "string" && DEMO_STATUSES.includes(value as DemoStatus);
}

export interface GetDemosResult {
  demos: DemoLead[];
  total: number;
  page: number;
  pageSize: number;
}

export interface GetDemosInput {
  status?: DemoStatus | null;
  search?: string | null;
  page?: number;
}

export async function getDemos({
  status,
  search,
  page = 1,
}: GetDemosInput): Promise<GetDemosResult> {
  const pageNumber = Math.max(1, page);
  const from = (pageNumber - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabaseAdmin
    .from("demo_leads")
    .select("*, count(*)", { head: true })
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `clinic_name.ilike.${term},doctor_name.ilike.${term},location_city.ilike.${term},phone.ilike.${term}`,
    );
  }

  const { count, error: countError } = await query;

  if (countError) {
    throw new Error(countError.message);
  }

  let dataQuery = supabaseAdmin
    .from("demo_leads")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (status) {
    dataQuery = dataQuery.eq("status", status);
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    dataQuery = dataQuery.or(
      `clinic_name.ilike.${term},doctor_name.ilike.${term},location_city.ilike.${term},phone.ilike.${term}`,
    );
  }

  const { data, error } = await dataQuery;

  if (error) {
    throw new Error(error.message);
  }

  return {
    demos: (data ?? []).map((row) => ({
      id: row.id,
      doctor_name: row.doctor_name,
      clinic_name: row.clinic_name,
      location_city: row.location_city,
      phone: row.phone,
      consent: !!row.consent,
      status: isDemoStatus(row.status) ? row.status : "new",
      created_at: row.created_at,
      updated_at: row.updated_at,
    })),
    total: count ?? 0,
    page: pageNumber,
    pageSize: PAGE_SIZE,
  };
}

export async function updateDemoStatus(
  id: number,
  status: unknown,
): Promise<DemoLead> {
  if (!isDemoStatus(status)) {
    throw new Error("Invalid status");
  }

  if (!Number.isInteger(id)) {
    throw new Error("Invalid id");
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

  return {
    id: data.id,
    doctor_name: data.doctor_name,
    clinic_name: data.clinic_name,
    location_city: data.location_city,
    phone: data.phone,
    consent: !!data.consent,
    status: isDemoStatus(data.status) ? data.status : "new",
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

export async function deleteDemo(id: number): Promise<void> {
  if (!Number.isInteger(id)) {
    throw new Error("Invalid id");
  }

  const { error } = await supabaseAdmin.from("demo_leads").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

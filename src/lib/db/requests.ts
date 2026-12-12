import { createAdminClient } from "@/lib/supabase/server";
import { REQUEST_STATUSES, type RequestStatus } from "@/lib/db/statuses";
import type { Request } from "@/lib/db/types";

const supabaseAdmin = createAdminClient();
const PAGE_SIZE = 50;

export interface ListRequestsResult {
  rows: Request[];
  total: number;
}

export interface ListRequestsInput {
  status?: RequestStatus | null;
  search?: string | null;
  page?: number;
  /** created_at >= fromIso */
  fromIso?: string;
  /** created_at < toIso */
  toIso?: string;
}

function isRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === "string" && REQUEST_STATUSES.includes(value as RequestStatus);
}

export async function listRequests({
  status,
  search,
  page = 1,
  fromIso,
  toIso,
}: ListRequestsInput): Promise<ListRequestsResult> {
  const pageNumber = Math.max(1, page);
  const from = (pageNumber - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabaseAdmin
    .from("requests")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (status && isRequestStatus(status)) {
    query = query.eq("status", status);
  }

  if (fromIso) query = query.gte("created_at", fromIso);
  if (toIso) query = query.lt("created_at", toIso);

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `clinic_name.ilike.${term},contact_name.ilike.${term},email.ilike.${term},phone.ilike.${term}`,
    );
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return {
    rows: (data ?? []).map((row) => ({
      ...row,
      id: Number(row.id),
      status: isRequestStatus(row.status) ? row.status : "new",
    })),
    total: count ?? 0,
  };
}

export async function countRequestsByStatus(): Promise<{
  total: number;
} & Record<RequestStatus, number>> {
  const counts: Record<RequestStatus, number> = {} as Record<RequestStatus, number>;

  for (const status of REQUEST_STATUSES) {
    const { count, error } = await supabaseAdmin
      .from("requests")
      .select("*", { count: "exact", head: true })
      .eq("status", status);

    if (error) {
      throw new Error(error.message);
    }

    counts[status] = count ?? 0;
  }

  const { count: totalCount, error: totalError } = await supabaseAdmin
    .from("requests")
    .select("*", { count: "exact", head: true });

  if (totalError) {
    throw new Error(totalError.message);
  }

  return {
    ...counts,
    total: totalCount ?? 0,
  };
}

export async function updateRequestStatus(
  id: number,
  status: unknown,
): Promise<Request> {
  if (!isRequestStatus(status)) {
    throw new Error("Invalid status");
  }

  if (!Number.isInteger(id)) {
    throw new Error("Invalid id");
  }

  const { data, error } = await supabaseAdmin
    .from("requests")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    ...data,
    id: Number(data.id),
    status: isRequestStatus(data.status) ? data.status : "new",
  };
}

export async function deleteRequest(id: number): Promise<void> {
  if (!Number.isInteger(id)) {
    throw new Error("Invalid id");
  }

  const { error } = await supabaseAdmin
    .from("requests")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}

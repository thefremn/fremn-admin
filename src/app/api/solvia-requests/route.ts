import { supabaseAdmin } from "@/lib/supabase";
import { getApiUser } from "@/lib/api-auth";
import { LEAD_STATUSES } from "@/types";
import { rangeFromSearchParams } from "@/lib/date-range";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { fromIso, toIso } = rangeFromSearchParams(new URL(request.url).searchParams);
  let query = supabaseAdmin
    .from("solvia_requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (fromIso) query = query.gte("created_at", fromIso);
  if (toIso) query = query.lt("created_at", toIso);

  const { data, error } = await query;

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data ?? []);
}

export async function PATCH(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: unknown;
    status?: unknown;
  } | null;

  const id = body?.id;
  const status = body?.status;

  if (typeof id !== "string" || id.length === 0) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  if (typeof status !== "string" || !LEAD_STATUSES.includes(status as (typeof LEAD_STATUSES)[number])) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("solvia_requests")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json(data);
}

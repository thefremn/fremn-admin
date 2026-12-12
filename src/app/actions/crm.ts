"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { getApiUser } from "@/lib/api-auth";
import {
  REQUEST_STATUSES,
  DEMO_STATUSES,
} from "@/lib/db/statuses";

const supabaseAdmin = createAdminClient();

type TableName = "requests" | "solvia_requests" | "demo_leads";

const TABLE_STATUSES: Record<TableName, readonly string[]> = {
  requests: REQUEST_STATUSES,
  solvia_requests: REQUEST_STATUSES,
  demo_leads: DEMO_STATUSES,
};

const TABLE_PATHS: Record<TableName, string> = {
  requests: "/dashboard",
  solvia_requests: "/dashboard",
  demo_leads: "/dashboard/demos",
};

/* Server actions are reachable by direct POST, so each one checks the session itself. */
const NOT_SIGNED_IN = "You are signed out. Sign in again and retry.";

function isValidTable(table: unknown): table is TableName {
  return (
    typeof table === "string" &&
    (table === "requests" ||
      table === "solvia_requests" ||
      table === "demo_leads")
  );
}

export type CrmActionResult =
  | { ok: true; row: unknown }
  | { ok: false; error: string };

export async function setStatus({
  table,
  id,
  status,
}: {
  table: TableName;
  id: string | number;
  status: string;
}): Promise<CrmActionResult> {
  if (!(await getApiUser())) {
    return { ok: false, error: NOT_SIGNED_IN };
  }
  if (!isValidTable(table)) {
    return { ok: false, error: "Invalid table" };
  }

  const allowed = TABLE_STATUSES[table];
  if (!allowed.includes(status)) {
    return { ok: false, error: "Invalid status" };
  }

  if (table === "demo_leads") {
    const { data, error } = await supabaseAdmin
      .from("demo_leads")
      .update({ status })
      .eq("id", String(id))
      .select()
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath(TABLE_PATHS[table]);
    return { ok: true, row: data };
  }

  const numericId = Number(id);
  if (!Number.isInteger(numericId)) {
    return { ok: false, error: "Invalid id" };
  }

  const { data, error } = await supabaseAdmin
    .from(table)
    .update({ status })
    .eq("id", numericId)
    .select()
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(TABLE_PATHS[table]);
  return { ok: true, row: data };
}

export async function removeRecord({
  table,
  id,
}: {
  table: TableName;
  id: string | number;
}): Promise<CrmActionResult> {
  if (!(await getApiUser())) {
    return { ok: false, error: NOT_SIGNED_IN };
  }
  if (!isValidTable(table)) {
    return { ok: false, error: "Invalid table" };
  }

  if (table === "demo_leads") {
    const { error } = await supabaseAdmin
      .from("demo_leads")
      .delete()
      .eq("id", String(id));

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath(TABLE_PATHS[table]);
    return { ok: true, row: null };
  }

  const parsed = parseIds(table, [id]);
  if (!parsed) {
    return { ok: false, error: "Invalid id" };
  }

  const { error } = await supabaseAdmin
    .from(table)
    .delete()
    .eq("id", parsed[0]);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(TABLE_PATHS[table]);
  return { ok: true, row: null };
}

const MAX_BULK = 500;

/** requests ids are bigints; Solvia ids are uuids. Null if any id is malformed. */
function parseIds(table: TableName, ids: readonly (string | number)[]): (number | string)[] | null {
  if (table === "requests") {
    const nums = ids.map(Number);
    return nums.every((n) => Number.isSafeInteger(n) && n > 0) ? nums : null;
  }
  const strs = ids.map(String);
  return strs.every((s) => /^[\w-]{1,64}$/.test(s)) ? strs : null;
}

export type BulkRemoveResult = { ok: true; deleted: number } | { ok: false; error: string };

/** Delete many rows of one table in a single query. */
export async function removeRecords({
  table,
  ids,
}: {
  table: TableName;
  ids: (string | number)[];
}): Promise<BulkRemoveResult> {
  if (!(await getApiUser())) {
    return { ok: false, error: NOT_SIGNED_IN };
  }
  if (!isValidTable(table)) {
    return { ok: false, error: "Invalid table" };
  }
  if (!Array.isArray(ids) || ids.length === 0) {
    return { ok: false, error: "Nothing selected" };
  }
  if (ids.length > MAX_BULK) {
    return { ok: false, error: `You can delete up to ${MAX_BULK} rows at once` };
  }
  const parsed = parseIds(table, ids);
  if (!parsed) {
    return { ok: false, error: "Invalid id" };
  }

  const { data, error } = await supabaseAdmin
    .from(table)
    .delete()
    .in("id", parsed)
    .select("id");

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(TABLE_PATHS[table]);
  return { ok: true, deleted: data?.length ?? 0 };
}

"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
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

  const numericId = Number(id);
  if (!Number.isInteger(numericId)) {
    return { ok: false, error: "Invalid id" };
  }

  const { error } = await supabaseAdmin
    .from(table)
    .delete()
    .eq("id", numericId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(TABLE_PATHS[table]);
  return { ok: true, row: null };
}

import { getApiUser } from "@/lib/api-auth";
import { rangeFromSearchParams } from "@/lib/date-range";
import { fetchExportRows, toCsv, toXlsx } from "@/lib/export/build";
import { NUMERIC_ID_TABLES, isExportTable } from "@/lib/export/tables";

export const dynamic = "force-dynamic";

const MAX_IDS = 1000;

/**
 * GET /api/export?table=requests&format=csv|xlsx
 *   &from=<iso>&to=<iso>&status=…&search=…   (everything matching)
 *   or &ids=1,2,3                            (just the selection)
 * Responds with the file; X-Row-Count says how many rows it holds.
 */
export async function GET(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = new URL(request.url).searchParams;
  const table = sp.get("table");
  const format = sp.get("format");
  if (!isExportTable(table)) {
    return Response.json({ error: "Unknown table" }, { status: 400 });
  }
  if (format !== "csv" && format !== "xlsx") {
    return Response.json({ error: "Format must be csv or xlsx" }, { status: 400 });
  }

  let ids: string[] | undefined;
  const idsParam = sp.get("ids");
  if (idsParam !== null) {
    ids = idsParam.split(",").map((s) => s.trim()).filter(Boolean);
    const valid = NUMERIC_ID_TABLES.includes(table)
      ? ids.every((id) => /^\d+$/.test(id))
      : ids.every((id) => /^[\w-]{1,64}$/.test(id));
    if (ids.length === 0 || ids.length > MAX_IDS || !valid) {
      return Response.json({ error: "Invalid selection" }, { status: 400 });
    }
  }

  try {
    const rows = await fetchExportRows(table, {
      ...rangeFromSearchParams(sp),
      status: sp.get("status") || undefined,
      search: sp.get("search") || undefined,
      ids,
    });
    const headers = {
      "Cache-Control": "no-store",
      "X-Row-Count": String(rows.length),
    };
    if (format === "csv") {
      return new Response(toCsv(table, rows), {
        headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${table}.csv"` },
      });
    }
    const file = await toXlsx(table, rows);
    return new Response(new Uint8Array(file), {
      headers: {
        ...headers,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${table}.xlsx"`,
      },
    });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Export failed" }, { status: 500 });
  }
}

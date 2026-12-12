import { toast } from "sonner";
import { type DateRange, rangeSlug, rangeToQuery } from "@/lib/date-range";
import { EXPORT_FILE_STEM, type ExportFormat, type ExportTable } from "@/lib/export/tables";

export interface ExportRequest {
  table: ExportTable;
  format: ExportFormat;
  /** Everything matching these filters… */
  range?: DateRange;
  status?: string | null;
  search?: string;
  /** …or exactly these rows. */
  ids?: (string | number)[];
}

/**
 * Asks /api/export for the file and saves it. Toasts the outcome; resolves
 * to the number of rows exported (0 when there was nothing to export).
 */
export async function downloadExport(req: ExportRequest): Promise<number> {
  const params = new URLSearchParams({ table: req.table, format: req.format });
  if (req.ids) {
    params.set("ids", req.ids.join(","));
  } else {
    for (const [k, v] of Object.entries(rangeToQuery(req.range ?? { from: null, to: null }))) params.set(k, v);
    if (req.status) params.set("status", req.status);
    if (req.search?.trim()) params.set("search", req.search.trim());
  }

  try {
    const res = await fetch(`/api/export?${params}`, { cache: "no-store" });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? `Export failed (${res.status})`);
    }
    const count = Number(res.headers.get("X-Row-Count") ?? "0");
    if (count === 0) {
      toast("Nothing to export", { description: "No rows match the current date range and filters." });
      return 0;
    }

    const scope = req.ids ? `selected-${count}` : rangeSlug(req.range ?? { from: null, to: null });
    const filename = `${EXPORT_FILE_STEM[req.table]}-${scope}.${req.format}`;
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    toast.success(`Exported ${count} row${count === 1 ? "" : "s"}`, { description: filename });
    return count;
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Export failed");
    return 0;
  }
}

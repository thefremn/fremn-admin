import "server-only";
import writeXlsxFile from "write-excel-file/node";
import type { Row } from "write-excel-file/node";
import { createAdminClient } from "@/lib/supabase/server";
import { DEMO_STATUS_LABELS, REQUEST_STATUS_LABELS } from "@/lib/db/statuses";
import { EXPORT_ROW_LIMIT, NUMERIC_ID_TABLES, type ExportTable } from "@/lib/export/tables";

type DbRow = Record<string, unknown>;
type CellValue = string | number | boolean | null;

interface ExportColumn {
  header: string;
  /** Excel column width, in characters. */
  width: number;
  value: (row: DbRow) => CellValue;
}

const TIME_ZONE = "Asia/Kolkata";
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
/** "2026-12-12 19:34" in IST: sorts as text, reads the way the team expects. */
function dateTime(v: unknown): string {
  if (!v) return "";
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return str(v);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}
const label = (labels: Record<string, string>) => (row: DbRow) => labels[str(row.status)] ?? str(row.status);

const SPECS: Record<ExportTable, { search: string[]; columns: ExportColumn[] }> = {
  requests: {
    search: ["clinic_name", "contact_name", "email", "phone"],
    columns: [
      { header: "Received (IST)", width: 18, value: (r) => dateTime(r.created_at) },
      { header: "Clinic", width: 28, value: (r) => str(r.clinic_name) },
      { header: "Contact", width: 22, value: (r) => str(r.contact_name) },
      { header: "Phone", width: 18, value: (r) => str(r.phone) },
      { header: "Email", width: 30, value: (r) => str(r.email) },
      { header: "Specialty", width: 20, value: (r) => str(r.specialty) },
      { header: "Status", width: 14, value: label(REQUEST_STATUS_LABELS) },
      { header: "Automation note", width: 40, value: (r) => str(r.automation_note) },
      { header: "ID", width: 8, value: (r) => str(r.id) },
    ],
  },
  demo_leads: {
    search: ["clinic_name", "doctor_name", "location_city", "phone"],
    columns: [
      { header: "Received (IST)", width: 18, value: (r) => dateTime(r.created_at) },
      { header: "Clinic", width: 28, value: (r) => str(r.clinic_name) },
      { header: "Doctor", width: 22, value: (r) => str(r.doctor_name) },
      { header: "City", width: 16, value: (r) => str(r.location_city) },
      { header: "Phone", width: 18, value: (r) => str(r.phone) },
      { header: "Consent", width: 10, value: (r) => (r.consent ? "Yes" : "No") },
      { header: "Status", width: 16, value: label(DEMO_STATUS_LABELS) },
      { header: "Updated (IST)", width: 18, value: (r) => dateTime(r.updated_at) },
      { header: "ID", width: 38, value: (r) => str(r.id) },
    ],
  },
  solvia_requests: {
    search: ["name", "email", "phone", "source"],
    columns: [
      { header: "Received (IST)", width: 18, value: (r) => dateTime(r.created_at) },
      { header: "Name", width: 24, value: (r) => str(r.name) },
      { header: "Email", width: 30, value: (r) => str(r.email) },
      { header: "Phone", width: 18, value: (r) => str(r.phone) },
      { header: "Organization", width: 24, value: (r) => str(r.organization) },
      { header: "Source", width: 16, value: (r) => str(r.source) },
      { header: "Status", width: 14, value: label(REQUEST_STATUS_LABELS) },
      { header: "Message", width: 60, value: (r) => str(r.message) },
      { header: "ID", width: 38, value: (r) => str(r.id) },
    ],
  },
  blog_posts: {
    search: ["title", "author_name", "slug", "tag"],
    columns: [
      { header: "Created (IST)", width: 18, value: (r) => dateTime(r.created_at) },
      { header: "Title", width: 48, value: (r) => str(r.title) },
      { header: "Slug", width: 36, value: (r) => str(r.slug) },
      { header: "Author", width: 20, value: (r) => str(r.author_name) },
      { header: "Tag", width: 16, value: (r) => str(r.tag) },
      { header: "Published", width: 10, value: (r) => (r.published ? "Yes" : "No") },
      { header: "Published at (IST)", width: 18, value: (r) => dateTime(r.published_at) },
      { header: "Read time (min)", width: 14, value: (r) => (typeof r.read_time_minutes === "number" ? r.read_time_minutes : null) },
      { header: "Excerpt", width: 60, value: (r) => str(r.excerpt) },
      { header: "ID", width: 8, value: (r) => str(r.id) },
    ],
  },
};

export interface ExportQuery {
  fromIso?: string;
  toIso?: string;
  status?: string;
  search?: string;
  /** Only these rows (an export of the selection). */
  ids?: string[];
}

/** PostgREST `or` filter values can't contain these; strip them from search text. */
const cleanSearch = (s: string) => s.replace(/[,()%*\\]/g, " ").trim();

export async function fetchExportRows(table: ExportTable, q: ExportQuery): Promise<DbRow[]> {
  const supabase = createAdminClient();
  // blog body_html can be large and isn't useful in a spreadsheet.
  const select = table === "blog_posts"
    ? "id,created_at,title,slug,author_name,tag,published,published_at,read_time_minutes,excerpt"
    : "*";
  let query = supabase.from(table).select(select).order("created_at", { ascending: false });

  if (q.ids) {
    const ids = NUMERIC_ID_TABLES.includes(table) ? q.ids.map(Number) : q.ids;
    query = query.in("id", ids);
  } else {
    if (q.fromIso) query = query.gte("created_at", q.fromIso);
    if (q.toIso) query = query.lt("created_at", q.toIso);
    if (q.status && table !== "blog_posts") query = query.eq("status", q.status);
    const term = q.search ? cleanSearch(q.search) : "";
    if (term) query = query.or(SPECS[table].search.map((c) => `${c}.ilike.%${term}%`).join(","));
  }

  const { data, error } = await query.limit(EXPORT_ROW_LIMIT);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as DbRow[];
}

/**
 * Cells from public website forms could start with "=", "+", "-" or "@" and
 * run as a formula when the CSV is opened in Excel (CSV injection). Prefix
 * those with an apostrophe, but leave plain phone numbers like "+91 98…" alone.
 */
function safeCsvText(s: string): string {
  if (/^[=@\t\r]/.test(s)) return `'${s}`;
  if (/^[+-]/.test(s) && !/^[+-]?[\d\s().-]+$/.test(s)) return `'${s}`;
  return s;
}

export function toCsv(table: ExportTable, rows: DbRow[]): string {
  const cols = SPECS[table].columns;
  const cell = (v: CellValue) => {
    if (v === null) return "";
    const s = typeof v === "string" ? safeCsvText(v) : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.map((c) => cell(c.header)).join(",")];
  for (const r of rows) lines.push(cols.map((c) => cell(c.value(r))).join(","));
  // BOM so Excel opens UTF-8 (names in Hindi etc.) correctly; CRLF per RFC 4180.
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export async function toXlsx(table: ExportTable, rows: DbRow[]): Promise<Buffer> {
  const cols = SPECS[table].columns;
  const data: Row[] = [
    cols.map((c) => ({ value: c.header, fontWeight: "bold" as const })),
    // Plain values only: strings are written as text, never as formulas.
    ...rows.map((r) => cols.map((c) => c.value(r))),
  ];
  return writeXlsxFile(data, {
    sheet: "Export",
    columns: cols.map((c) => ({ width: c.width })),
    stickyRowsCount: 1,
  }).toBuffer();
}

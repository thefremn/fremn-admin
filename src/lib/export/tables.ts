/**
 * What each exportable table looks like in a CSV / Excel file.
 * Shared by the export route (server) and the UI (labels, file names).
 */
export const EXPORT_TABLES = ["requests", "demo_leads", "solvia_requests", "blog_posts"] as const;
export type ExportTable = (typeof EXPORT_TABLES)[number];
export type ExportFormat = "csv" | "xlsx";

export const isExportTable = (v: unknown): v is ExportTable =>
  typeof v === "string" && (EXPORT_TABLES as readonly string[]).includes(v);

/** File-name stem, e.g. fremn-form-submissions-last-7-days.csv */
export const EXPORT_FILE_STEM: Record<ExportTable, string> = {
  requests: "fremn-form-submissions",
  demo_leads: "fremn-demos",
  solvia_requests: "fremn-solvia-requests",
  blog_posts: "fremn-blog-posts",
};

/** Ids are bigints for requests/blog and uuids (strings) for demos/Solvia. */
export const NUMERIC_ID_TABLES: readonly ExportTable[] = ["requests", "blog_posts"];

/** Most rows one export will return. */
export const EXPORT_ROW_LIMIT = 10_000;

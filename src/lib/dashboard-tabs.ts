export const DASHBOARD_TABS = [
  "overview",
  "form-submissions",
  "demos-created",
  "solvia-requests",
  "blog-posts",
] as const;

export type DashboardTab = (typeof DASHBOARD_TABS)[number];

export function parseDashboardTab(value: string | null): DashboardTab {
  return (DASHBOARD_TABS as readonly string[]).includes(value ?? "")
    ? (value as DashboardTab)
    : "overview";
}

/**
 * Date ranges for filtering and exporting list views.
 *
 * A range is two calendar days (YYYY-MM-DD, both inclusive) in the
 * browser's local time zone; null means "open" on that side. The browser
 * turns it into exact instants (`rangeToQuery`) so the server never has to
 * guess the user's time zone.
 */
export interface DateRange {
  from: string | null;
  to: string | null;
}

export const ALL_TIME: DateRange = { from: null, to: null };

const pad = (n: number) => String(n).padStart(2, "0");
export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Local midnight of a YYYY-MM-DD day, or null if it isn't a real date. */
export function parseDay(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null;
}

export interface DatePreset {
  key: string;
  label: string;
  range: () => DateRange;
}

export const DATE_PRESETS: DatePreset[] = [
  { key: "all", label: "All time", range: () => ALL_TIME },
  { key: "today", label: "Today", range: () => ({ from: toDay(new Date()), to: toDay(new Date()) }) },
  { key: "7d", label: "Last 7 days", range: () => ({ from: toDay(addDays(new Date(), -6)), to: toDay(new Date()) }) },
  { key: "30d", label: "Last 30 days", range: () => ({ from: toDay(addDays(new Date(), -29)), to: toDay(new Date()) }) },
  {
    key: "month",
    label: "This month",
    range: () => {
      const n = new Date();
      return { from: toDay(new Date(n.getFullYear(), n.getMonth(), 1)), to: toDay(n) };
    },
  },
  {
    key: "last-month",
    label: "Last month",
    range: () => {
      const n = new Date();
      return {
        from: toDay(new Date(n.getFullYear(), n.getMonth() - 1, 1)),
        to: toDay(new Date(n.getFullYear(), n.getMonth(), 0)),
      };
    },
  },
  { key: "90d", label: "Last 90 days", range: () => ({ from: toDay(addDays(new Date(), -89)), to: toDay(new Date()) }) },
  {
    key: "year",
    label: "This year",
    range: () => {
      const n = new Date();
      return { from: toDay(new Date(n.getFullYear(), 0, 1)), to: toDay(n) };
    },
  },
];

export const isAllTime = (r: DateRange) => !r.from && !r.to;

/** The preset a range equals today, if any. */
export function matchPreset(r: DateRange): DatePreset | undefined {
  return DATE_PRESETS.find((p) => {
    const pr = p.range();
    return pr.from === r.from && pr.to === r.to;
  });
}

const fmt = (day: string, withYear: boolean) =>
  parseDay(day)?.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }) ?? day;

/** "Last 7 days", "3 Dec – 12 Dec 2026", "Since 1 Dec 2026", … */
export function rangeLabel(r: DateRange): string {
  const preset = matchPreset(r);
  if (preset) return preset.label;
  if (r.from && r.to) {
    if (r.from === r.to) return fmt(r.from, true);
    const sameYear = r.from.slice(0, 4) === r.to.slice(0, 4);
    return `${fmt(r.from, !sameYear)} – ${fmt(r.to, true)}`;
  }
  if (r.from) return `Since ${fmt(r.from, true)}`;
  if (r.to) return `Until ${fmt(r.to, true)}`;
  return "All time";
}

/** Used in export file names: "2026-12-01_to_2026-12-12", "all-time". */
export function rangeSlug(r: DateRange): string {
  if (isAllTime(r)) return "all-time";
  return `${r.from ?? "start"}_to_${r.to ?? toDay(new Date())}`;
}

/** Query params for the API: exact instants, `to` exclusive (start of the day after). */
export function rangeToQuery(r: DateRange): Record<string, string> {
  const q: Record<string, string> = {};
  const from = r.from ? parseDay(r.from) : null;
  const to = r.to ? parseDay(r.to) : null;
  if (from) q.from = from.toISOString();
  if (to) q.to = addDays(to, 1).toISOString();
  return q;
}

/** Server side: read and validate `from` / `to` instants from a request. */
export function rangeFromSearchParams(sp: URLSearchParams): { fromIso?: string; toIso?: string } {
  const read = (key: string) => {
    const v = sp.get(key);
    if (!v) return undefined;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  };
  return { fromIso: read("from"), toIso: read("to") };
}

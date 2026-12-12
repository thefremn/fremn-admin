"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DetailPanel } from "@/components/DetailPanel";
import { BulkBar } from "@/components/BulkBar";
import { DataTable } from "@/components/DataTable";
import { StatusTag } from "@/components/ui/status-tag";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteDialog } from "@/components/DeleteDialog";
import {
  REQUEST_STATUSES,
  REQUEST_STATUS_LABELS,
  type RequestStatus,
  DEMO_STATUSES,
  DEMO_STATUS_LABELS,
  type DemoStatus,
} from "@/lib/db/statuses";
import { StatusSelect } from "@/components/ui/status-select";
import type { Request, DemoLead } from "@/lib/db/types";
import type { SolviaRequest, BlogPost } from "@/types";
import { toast } from "sonner";
import { setStatus, removeRecords } from "@/app/actions/crm";
import { removeBlogPost, bulkRemove } from "@/app/actions/blog";
import { parseDashboardTab } from "@/lib/dashboard-tabs";
import { Overview } from "@/components/overview/Overview";
import { RowEditButton } from "@/components/RowEditButton";
import { ContactActions } from "@/components/ContactActions";
import { DateRangePicker } from "@/components/DateRangePicker";
import { ExportMenu } from "@/components/ExportMenu";
import { ALL_TIME, type DateRange, isAllTime, rangeLabel, rangeToQuery } from "@/lib/date-range";
import { downloadExport } from "@/lib/export/download";
import type { ExportTable } from "@/lib/export/tables";

// ========================================================================
// Shared toolbar: search · status filter · date range · export
// ========================================================================

function AreaToolbar({
  search,
  onSearchChange,
  placeholder,
  range,
  onRangeChange,
  exportScope,
  onExport,
  children,
}: {
  search: string;
  onSearchChange: (v: string) => void;
  placeholder: string;
  range: DateRange;
  onRangeChange: (r: DateRange) => void;
  /** Omit both to hide the Export button. */
  exportScope?: string;
  onExport?: (format: "csv" | "xlsx") => Promise<unknown>;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        className="ink-underline w-full max-w-[320px] font-sans text-[15px] font-[350] leading-[22px] tracking-[-0.15px] text-ink placeholder-ink-subtle"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      {children}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <DateRangePicker value={range} onChange={onRangeChange} />
        {onExport && <ExportMenu scope={exportScope ?? "Current view"} onExport={onExport} />}
      </div>
    </div>
  );
}

/** "12 rows · Last 7 days · status New · matching “dr”" */
function describeScope(count: number, range: DateRange, extra: (string | false | null | undefined)[] = []) {
  return [`${count} row${count === 1 ? "" : "s"}`, rangeLabel(range), ...extra].filter(Boolean).join(" · ");
}

function exportFor(table: ExportTable, filters: { range: DateRange; status?: string | null; search?: string }) {
  return (format: "csv" | "xlsx") => downloadExport({ table, format, ...filters });
}

function exportSelected(table: ExportTable, ids: (string | number)[]) {
  return (format: "csv" | "xlsx") => downloadExport({ table, format, ids });
}

/** Adds or removes many ids at once (shift+click ranges). */
function setMany<T>(prev: Set<T>, ids: T[], checked: boolean): Set<T> {
  const next = new Set(prev);
  for (const id of ids) {
    if (checked) next.add(id);
    else next.delete(id);
  }
  return next;
}


// ========================================================================
// Column configs
// ========================================================================

const DEMOS_CREATED_COLUMNS = [
  { key: "clinic_name", label: "NAME", isName: true, width: "260px" },
  { key: "location_city", label: "CITY", isMeta: true, width: "140px" },
  { key: "phone", label: "PHONE", isMeta: true, width: "140px" },
  { key: "consent", label: "CONSENT", isMeta: true, width: "100px" },
  {
    key: "created_at",
    label: "RECEIVED",
    isMeta: true,
    width: "140px",
    render: (row: DemoLead) =>
      new Date(row.created_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
  },
] as const;

const SOLVIA_REQUESTS_COLUMNS = [
  { key: "name", label: "NAME", isName: true, width: "220px" },
  { key: "email", label: "EMAIL", isMeta: true, width: "220px" },
  {
    key: "created_at",
    label: "RECEIVED",
    isMeta: true,
    width: "140px",
    render: (row: SolviaRequest) =>
      new Date(row.created_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
  },
  { key: "status", label: "STATUS", isStatus: true, width: "140px", render: (row: SolviaRequest) =>
    <StatusTag status={row.status} /> },
] as const;

const BLOG_POSTS_COLUMNS = [
  { key: "title", label: "NAME", isName: true, width: "300px" },
  {
    key: "created_at",
    label: "PUBLISHED",
    isMeta: true,
    width: "140px",
    render: (row: BlogPost) => row.published_at
      ? new Date(row.published_at).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—",
  },
  { key: "status", label: "STATUS", isStatus: true, width: "140px", render: (row: BlogPost) =>
    <StatusTag status={row.published ? "published" : "draft"} /> },
] as const;

// ========================================================================
// Work area 1: Form submissions (Pilot Requests)
// ========================================================================

function FormSubmissionsArea() {
  const [data, setData] = useState<Request[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [range, setRange] = useState<DateRange>(ALL_TIME);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: number;
    clinicName: string;
  } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  interface RequestsApiResponse {
    requests: Request[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<string, number>;
  }

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        status: statusFilter ?? "",
        search: searchQuery,
        page: String(page),
        ...rangeToQuery(range),
      });
      const res = await fetch(`/api/requests?${params}`);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string };
        throw new Error(body?.error ?? `Failed to load requests (${res.status})`);
      }
      const result = (await res.json()) as RequestsApiResponse;
      setData(result.requests);
      setTotal(result.total);
      setPage(result.page);
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load requests");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, page, range]);

  // Data fetch on mount / when filters change.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadRequests();
  }, [loadRequests]);

  const handleRowClick = (row: Request) => {
    setSelectedRowId(row.id);
  };

  const row = data.find((r) => r.id === selectedRowId);

  const activities: { time: string; title: string; copy?: string; active?: boolean }[] = [];

  const handleRowSelect = (id: string | number, checked: boolean) => {
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(numericId); else next.delete(numericId);
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? new Set(data.map((d) => d.id)) : new Set());
  };

  const handleRowsSelect = (ids: (string | number)[], checked: boolean) => {
    setSelectedIds((prev) => setMany(prev, ids.map(Number), checked));
  };

  const handleStatusChange = async (id: number, status: RequestStatus) => {
    const r = data.find((d) => d.id === id);
    if (!r || r.status === status) return;
    const prev = r.status;
    setData((ds) => ds.map((d) => (d.id === id ? { ...d, status } : d)));
    setError(null);
    try {
      const result = await setStatus({ table: "requests", id, status });
      if (!result.ok) {
        throw new Error(result.error);
      }
      toast.success(`Marked as ${status.replace("_", " ")}`);
    } catch (err) {
      setData((ds) => ds.map((d) => (d.id === id ? { ...d, status: prev } : d)));
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleOpenDelete = () => {
    if (!row) return;
    setDeleteTarget({ id: row.id, clinicName: row.clinic_name });
    setDeleteDialogOpen(true);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteTarget({ id: 0, clinicName: `${selectedIds.size} selected requests` });
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const ids = deleteTarget.id === 0 ? [...selectedIds] : [deleteTarget.id];
    setDeletingId(ids[0]);
    try {
      const result = await removeRecords({ table: "requests", ids });
      if (!result.ok) {
        throw new Error(result.error);
      }
      setData((ds) => ds.filter((d) => !ids.includes(d.id)));
      setTotal((t) => Math.max(0, t - result.deleted));
      setSelectedRowId(null);
      setSelectedIds(new Set());
      setDeleteTarget(null);
      setDeleteDialogOpen(false);
      toast.success(`Deleted ${result.deleted} form submission${result.deleted === 1 ? "" : "s"}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete request";
      setError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  const emptyStateText =
    data.length === 0
      ? !isAllTime(range)
        ? `No form submissions in this date range (${rangeLabel(range)}).`
        : statusFilter || searchQuery
          ? "No requests match these filters."
          : "No form submissions yet."
      : "";

  const columns = [
    { key: "clinic_name", label: "NAME", isName: true, width: "260px" },
    { key: "contact_name", label: "CONTACT", isMeta: true, width: "160px" },
    { key: "specialty", label: "SPECIALTY", isMeta: true, width: "150px" },
    { key: "phone", label: "PHONE", isMeta: true, width: "140px" },
    { key: "email", label: "EMAIL", isMeta: true, width: "220px" },
    {
      key: "contact_actions",
      label: "REACH OUT",
      width: "130px",
      render: (row: Request) => <ContactActions phone={row.phone} email={row.email} name={row.contact_name} size="sm" />,
    },
    {
      key: "created_at",
      label: "RECEIVED",
      isMeta: true,
      width: "140px",
      render: (row: Request) =>
        new Date(row.created_at).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
    },
    {
      key: "status",
      label: "STATUS",
      isStatus: true,
      width: "140px",
      render: (row: Request) => (
        <StatusSelect
          value={row.status}
          options={REQUEST_STATUSES}
          labels={REQUEST_STATUS_LABELS}
          onChange={(status) => handleStatusChange(row.id, status)}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AreaToolbar
        search={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        placeholder="Search clinic, contact, email or phone"
        range={range}
        onRangeChange={(r) => {
          setRange(r);
          setPage(1);
        }}
        exportScope={describeScope(total, range, [statusFilter && REQUEST_STATUS_LABELS[statusFilter], searchQuery && `matching “${searchQuery}”`])}
        onExport={exportFor("requests", { range, status: statusFilter, search: searchQuery })}
      >
        {statusFilter !== null && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter(null);
              setPage(1);
            }}
            className="text-xs font-sans text-ink-inactive hover:text-ink underline underline-offset-4"
          >
            Clear filter
          </button>
        )}
      </AreaToolbar>

      {error && (
        <div
          role="alert"
          className="border border-hairline bg-canvas p-3 flex items-center gap-3 rounded-none text-sm font-sans text-ink mb-4"
        >
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => loadRequests()}
            className="text-ink-xs underline underline-offset-4 hover:text-ink-inactive transition-colors font-sans text-[13px] leading-[18px]"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse rounded-full w-8 h-8 bg-ink" />
        </div>
      ) : data.length === 0 ? (
        <EmptyState>
          <p>{emptyStateText}</p>
        </EmptyState>
      ) : (
        <>
          <DataTable
            columns={columns as never[]}
            data={data}
            selectedIds={selectedIds}
            onRowSelect={handleRowSelect}
            onRowsSelect={handleRowsSelect}
            onSelectAll={handleSelectAll}
            onRowClick={handleRowClick}
            selectedRowId={selectedRowId}
            emptyState={
              <EmptyState>
                <p>{emptyStateText}</p>
              </EmptyState>
            }
          />
          <div className="mt-4 flex items-center gap-3 text-[13px] font-sans tabular-nums text-ink-inactive">
            <span>Page {page}</span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="px-2 py-1 rounded-none hover:bg-surface-toggle"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={data.length < 50 || loading}
              className="px-2 py-1 rounded-none hover:bg-surface-toggle"
            >
              Next
            </button>
            <span className="mx-2">of {Math.ceil(total / 50)}</span>
          </div>
        </>
      )}

      {row && (
        <DetailPanel
          open
          contact={{ phone: row.phone, email: row.email, name: row.contact_name }}
          title={row.clinic_name}
          fields={[
            { label: "Clinic", value: row.clinic_name },
            { label: "Contact", value: row.contact_name },
            { label: "Phone", value: row.phone },
            { label: "Email", value: row.email },
            { label: "Specialty", value: row.specialty ?? "—" },
            { label: "Status", value: row.status },
            { label: "Automation note", value: row.automation_note ?? "—" },
            { label: "Received", value: row.created_at },
          ]}
          activities={activities}
          onDismiss={() => setSelectedRowId(null)}
          onOpenRecord={() => toast.success("Opening record")}
          onDelete={handleOpenDelete}
        />
      )}

      {selectedIds.size > 0 && (
        <BulkBar
          selectedCount={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          onExport={exportSelected("requests", [...selectedIds])}
          onDelete={handleBulkDelete}
          deleting={deletingId !== null}
        />
      )}

      <DeleteDialog
        open={deleteDialogOpen}
        title={deleteTarget?.id === 0 ? `Delete ${selectedIds.size} form submissions?` : "Delete this form submission?"}
        description={
          deleteTarget?.id === 0 ? (
            `The ${selectedIds.size} selected form submissions will be removed.`
          ) : (
            <>
              <span className="font-[500] text-ink-soft">{deleteTarget?.clinicName}</span> will be removed.
            </>
          )
        }
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialogOpen(false)}
        loading={deletingId !== null}
      />
    </div>
  );
}

// ========================================================================
// Work area 2: Demos created (Career Roles)
// ========================================================================

function DemosCreatedArea() {
  const [data, setData] = useState<DemoLead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<DemoStatus | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [range, setRange] = useState<DateRange>(ALL_TIME);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    clinicName: string;
  } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  interface DemosApiResponse {
    demos: DemoLead[];
    total: number;
    page: number;
    pageSize: number;
    counts: Record<string, number>;
  }

  const loadDemos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        status: statusFilter ?? "",
        search: searchQuery,
        page: String(page),
        ...rangeToQuery(range),
      });
      const res = await fetch(`/api/demos?${params}`);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string };
        throw new Error(body?.error ?? `Failed to load demos (${res.status})`);
      }
      const result = (await res.json()) as DemosApiResponse;
      setData(result.demos);
      setTotal(result.total);
      setPage(result.page);
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demos");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, page, range]);

  // Data fetch on mount / when filters change.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDemos();
  }, [loadDemos]);

  const handleDemosStatusChange = async (id: string, status: DemoStatus) => {
    const r = data.find((d) => d.id === id);
    if (!r || r.status === status) return;
    const prev = r.status;
    setData((ds) => ds.map((d) => (d.id === id ? { ...d, status } : d)));
    setError(null);
    try {
      const result = await setStatus({ table: "demo_leads", id, status });
      if (!result.ok) {
        throw new Error(result.error);
      }
      toast.success(`Marked as ${status.replace("_", " ")}`);
    } catch (err) {
      setData((ds) => ds.map((d) => (d.id === id ? { ...d, status: prev } : d)));
      setError(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleRowClick = (row: DemoLead) => {
    setSelectedRowId(row.id);
  };

  const row = data.find((r) => r.id === selectedRowId);

  const handleRowSelect = (id: string | number, checked: boolean) => {
    const stringId = String(id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(stringId); else next.delete(stringId);
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? new Set(data.map((d) => d.id)) : new Set());
  };

  const handleRowsSelect = (ids: (string | number)[], checked: boolean) => {
    setSelectedIds((prev) => setMany(prev, ids.map(String), checked));
  };

  const handleOpenDelete = () => {
    if (!row) return;
    setDeleteTarget({ id: row.id, clinicName: row.clinic_name });
    setDeleteDialogOpen(true);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteTarget({ id: "0", clinicName: `${selectedIds.size} selected demos` });
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const ids = deleteTarget.id === "0" ? [...selectedIds] : [deleteTarget.id];
    setDeletingId(ids[0]);
    try {
      const result = await removeRecords({ table: "demo_leads", ids });
      if (!result.ok) {
        throw new Error(result.error);
      }
      setData((ds) => ds.filter((d) => !ids.includes(d.id)));
      setTotal((t) => Math.max(0, t - result.deleted));
      setSelectedRowId(null);
      setSelectedIds(new Set());
      setDeleteTarget(null);
      setDeleteDialogOpen(false);
      toast.success(`Deleted ${result.deleted} demo${result.deleted === 1 ? "" : "s"}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete demo";
      setError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  const emptyStateText =
    data.length === 0
      ? !isAllTime(range)
        ? `No demos in this date range (${rangeLabel(range)}).`
        : statusFilter || searchQuery
          ? "No demos match these filters."
          : "No demos created yet."
      : "";

  return (
    <div className="space-y-6">
      <AreaToolbar
        search={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        placeholder="Search clinic, doctor, city or phone"
        range={range}
        onRangeChange={(r) => {
          setRange(r);
          setPage(1);
        }}
        exportScope={describeScope(total, range, [statusFilter && DEMO_STATUS_LABELS[statusFilter], searchQuery && `matching “${searchQuery}”`])}
        onExport={exportFor("demo_leads", { range, status: statusFilter, search: searchQuery })}
      >
        {statusFilter !== null && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter(null);
              setPage(1);
            }}
            className="text-xs font-sans text-ink-inactive hover:text-ink underline underline-offset-4"
          >
            Clear filter
          </button>
        )}
      </AreaToolbar>

      {error && (
        <div
          role="alert"
          className="border border-hairline bg-canvas p-3 flex items-center gap-3 rounded-none text-sm font-sans text-ink mb-4"
        >
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => loadDemos()}
            className="text-ink-xs underline underline-offset-4 hover:text-ink-inactive transition-colors font-sans text-[13px] leading-[18px]"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse rounded-full w-8 h-8 bg-ink" />
        </div>
      ) : data.length === 0 ? (
        <EmptyState>
          <p>{emptyStateText}</p>
        </EmptyState>
      ) : (
        <>
          <DataTable
            columns={[
              ...DEMOS_CREATED_COLUMNS,
              {
                key: "contact_actions",
                label: "REACH OUT",
                width: "130px",
                render: (row: DemoLead) => <ContactActions phone={row.phone} name={row.doctor_name || row.clinic_name} size="sm" />,
              },
              {
                key: "status",
                label: "STATUS",
                isStatus: true,
                width: "140px",
                render: (row: DemoLead) => (
                  <StatusSelect
                    value={row.status}
                    options={DEMO_STATUSES}
                    labels={DEMO_STATUS_LABELS}
                    onChange={(status) => handleDemosStatusChange(row.id, status)}
                  />
                ),
              },
            ] as never[]}
            data={data}
            selectedIds={selectedIds}
            onRowSelect={handleRowSelect}
            onRowsSelect={handleRowsSelect}
            onSelectAll={handleSelectAll}
            onRowClick={handleRowClick}
            selectedRowId={selectedRowId}
            emptyState={
              <EmptyState>
                <p>{emptyStateText}</p>
              </EmptyState>
            }
          />
          <div className="mt-4 flex items-center gap-3 text-[13px] font-sans tabular-nums text-ink-inactive">
            <span>Page {page}</span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="px-2 py-1 rounded-none hover:bg-surface-toggle"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={data.length < 50 || loading}
              className="px-2 py-1 rounded-none hover:bg-surface-toggle"
            >
              Next
            </button>
            <span className="mx-2">of {Math.ceil(total / 50)}</span>
          </div>
        </>
      )}

      {row && (
        <DetailPanel
          open
          contact={{ phone: row.phone, name: row.doctor_name || row.clinic_name }}
          title={row.clinic_name}
          fields={[
            { label: "Clinic", value: row.clinic_name },
            { label: "Doctor", value: row.doctor_name },
            { label: "City", value: row.location_city },
            { label: "Phone", value: row.phone },
            { label: "Consent", value: row.consent ? "Yes" : "No" },
            { label: "Status", value: row.status },
            { label: "Received", value: row.created_at },
            { label: "Updated", value: row.updated_at },
          ]}
          activities={[]}
          onDismiss={() => setSelectedRowId(null)}
          onOpenRecord={() => toast.success("Opening record")}
          onDelete={handleOpenDelete}
        />
      )}

      {selectedIds.size > 0 && (
        <BulkBar
          selectedCount={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          onExport={exportSelected("demo_leads", [...selectedIds])}
          onDelete={handleBulkDelete}
          deleting={deletingId !== null}
        />
      )}

      <DeleteDialog
        open={deleteDialogOpen}
        title={deleteTarget?.id === "0" ? `Delete ${selectedIds.size} demos?` : "Delete this demo?"}
        description={
          deleteTarget?.id === "0" ? (
            `The ${selectedIds.size} selected demos will be removed.`
          ) : (
            <>
              <span className="font-[500] text-ink-soft">{deleteTarget?.clinicName}</span> will be removed.
            </>
          )
        }
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialogOpen(false)}
        loading={deletingId !== null}
      />
    </div>
  );
}

// ========================================================================
// Work area 3: Solvia requests
// ========================================================================

function SolviaRequestsArea() {
  const [data, setData] = useState<SolviaRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>(ALL_TIME);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  // "bulk" = the selection; otherwise the id of the one open request.
  const [confirmDelete, setConfirmDelete] = useState<"bulk" | string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/solvia-requests?${new URLSearchParams(rangeToQuery(range))}`, { cache: "no-store" });
      const body = (await res.json().catch(() => null)) as SolviaRequest[] | { error?: string } | null;
      if (!res.ok || !Array.isArray(body)) {
        throw new Error((body && !Array.isArray(body) && body.error) || `Failed to load Solvia requests (${res.status})`);
      }
      setData(body);
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Solvia requests");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? data.filter((r) =>
        [r.name, r.email, r.phone, r.source].some((v) => (v ?? "").toLowerCase().includes(q)),
      )
    : data;

  const row = data.find((r) => r.id === selectedRowId);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const ids = confirmDelete === "bulk" ? [...selectedIds] : [confirmDelete];
    setDeleting(true);
    try {
      const result = await removeRecords({ table: "solvia_requests", ids });
      if (!result.ok) throw new Error(result.error);
      setData((ds) => ds.filter((d) => !ids.includes(d.id)));
      setSelectedIds((prev) => setMany(prev, ids, false));
      if (selectedRowId && ids.includes(selectedRowId)) setSelectedRowId(null);
      setConfirmDelete(null);
      toast.success(`Deleted ${result.deleted} Solvia request${result.deleted === 1 ? "" : "s"}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  const toDelete = confirmDelete && confirmDelete !== "bulk" ? data.find((r) => r.id === confirmDelete) : null;

  return (
    <div className="space-y-6">
      <AreaToolbar
        search={searchQuery}
        onSearchChange={setSearchQuery}
        placeholder="Search name, email, phone or source"
        range={range}
        onRangeChange={setRange}
        exportScope={describeScope(filtered.length, range, [q && `matching “${searchQuery.trim()}”`])}
        onExport={exportFor("solvia_requests", { range, search: searchQuery })}
      />

      {error && (
        <div role="alert" className="flex items-center gap-3 border border-hairline bg-canvas p-3 text-sm text-ink">
          <p className="flex-1">{error}</p>
          <button type="button" onClick={() => load()} className="text-[13px] underline underline-offset-4 hover:text-ink-inactive">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-pulse rounded-full bg-ink" />
        </div>
      ) : (
        <DataTable
          columns={[
            ...SOLVIA_REQUESTS_COLUMNS,
            {
              key: "contact_actions",
              label: "REACH OUT",
              width: "130px",
              render: (r: SolviaRequest) => <ContactActions phone={r.phone} email={r.email} name={r.name} size="sm" />,
            },
          ] as unknown as never[]}
          data={filtered}
          selectedIds={selectedIds}
          onRowSelect={(id, checked) => setSelectedIds((prev) => setMany(prev, [String(id)], checked))}
          onRowsSelect={(ids, checked) => setSelectedIds((prev) => setMany(prev, ids.map(String), checked))}
          onSelectAll={(checked) => setSelectedIds(checked ? new Set(filtered.map((r) => r.id)) : new Set())}
          onRowClick={(r: SolviaRequest) => setSelectedRowId(r.id)}
          selectedRowId={selectedRowId}
          emptyState={
            <EmptyState>
              {!isAllTime(range)
                ? `No Solvia requests in this date range (${rangeLabel(range)}).`
                : q
                  ? "No Solvia requests match this search."
                  : "No Solvia requests yet. New requests appear here as they come in."}
            </EmptyState>
          }
        />
      )}

      {row && (
        <DetailPanel
          open
          contact={{ phone: row.phone, email: row.email, name: row.name }}
          title={row.name}
          fields={[
            { label: "Name", value: row.name },
            { label: "Email", value: row.email },
            { label: "Phone", value: row.phone },
            { label: "Organization", value: row.organization ?? "—" },
            { label: "Source", value: row.source },
            { label: "Message", value: row.message },
            { label: "Status", value: row.status },
            { label: "Received", value: row.created_at },
          ]}
          activities={[]}
          onDismiss={() => setSelectedRowId(null)}
          onOpenRecord={() => toast.success("Opening record")}
          onDelete={() => setConfirmDelete(row.id)}
        />
      )}

      {selectedIds.size > 0 && (
        <BulkBar
          selectedCount={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          onExport={exportSelected("solvia_requests", [...selectedIds])}
          onDelete={() => setConfirmDelete("bulk")}
          deleting={deleting}
        />
      )}

      <DeleteDialog
        open={confirmDelete !== null}
        title={confirmDelete === "bulk" ? `Delete ${selectedIds.size} Solvia requests?` : "Delete this Solvia request?"}
        description={
          confirmDelete === "bulk" ? (
            `The ${selectedIds.size} selected Solvia requests will be removed.`
          ) : (
            <>
              <span className="font-[500] text-ink-soft">{toDelete?.name}</span> will be removed.
            </>
          )
        }
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

// ========================================================================
// Work area 4: Blog posts (date range + delete; no export)
// ========================================================================

function BlogPostsArea() {
  const router = useRouter();
  const [data, setData] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<DateRange>(ALL_TIME);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<"bulk" | number | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ pageSize: "100", ...rangeToQuery(range) });
    fetch(`/api/blog?${params}`, { cache: "no-store" })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as { rows?: BlogPost[]; error?: string } | null;
        if (!res.ok || !body) throw new Error(body?.error ?? `Failed to load posts (${res.status})`);
        if (!cancelled) {
          setData((body.rows ?? []) as BlogPost[]);
          setSelectedIds(new Set());
        }
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load posts");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? data.filter((r) => r.title.toLowerCase().includes(q) || (r.author_name ?? "").toLowerCase().includes(q))
    : data;

  const row = data.find((r) => r.id === selectedRowId);

  const handleDelete = async () => {
    if (confirmDelete === null) return;
    const ids = confirmDelete === "bulk" ? [...selectedIds] : [confirmDelete];
    setDeleting(true);
    try {
      const result = ids.length === 1 ? await removeBlogPost(ids[0]) : await bulkRemove(ids);
      if (!result.ok) throw new Error(result.formError || "Failed to delete");
      setData((ds) => ds.filter((d) => !ids.includes(d.id)));
      setSelectedIds((prev) => setMany(prev, ids, false));
      if (selectedRowId !== null && ids.includes(selectedRowId)) setSelectedRowId(null);
      setConfirmDelete(null);
      toast.success(`Deleted ${ids.length} post${ids.length === 1 ? "" : "s"}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  const toDelete = typeof confirmDelete === "number" ? data.find((r) => r.id === confirmDelete) : null;
  const publishedInBulk = confirmDelete === "bulk" && data.some((r) => selectedIds.has(r.id) && r.published);

  return (
    <div className="space-y-6">
      <AreaToolbar
        search={searchQuery}
        onSearchChange={setSearchQuery}
        placeholder="Search title or author"
        range={range}
        onRangeChange={(r) => {
          setLoading(true);
          setRange(r);
        }}
      />

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-pulse rounded-full bg-ink" />
        </div>
      ) : (
        <DataTable
          columns={[
            ...BLOG_POSTS_COLUMNS,
            {
              key: "actions",
              label: "",
              width: "100px",
              render: (r: BlogPost) => <RowEditButton href={`/dashboard/blog/${r.id}`} />,
            },
          ] as unknown as never[]}
          data={filtered}
          selectedIds={selectedIds}
          onRowSelect={(id, checked) => setSelectedIds((prev) => setMany(prev, [Number(id)], checked))}
          onRowsSelect={(ids, checked) => setSelectedIds((prev) => setMany(prev, ids.map(Number), checked))}
          onSelectAll={(checked) => setSelectedIds(checked ? new Set(filtered.map((r) => r.id)) : new Set())}
          onRowClick={(r: BlogPost) => setSelectedRowId(r.id)}
          selectedRowId={selectedRowId}
          emptyState={
            <EmptyState>
              {!isAllTime(range)
                ? `No posts created in this date range (${rangeLabel(range)}).`
                : q
                  ? "No posts match this search."
                  : "No blog posts yet. New posts appear here as they are created."}
            </EmptyState>
          }
        />
      )}

      {row && (
        <DetailPanel
          open
          title={row.title}
          fields={[
            { label: "Title", value: row.title },
            { label: "Slug", value: row.slug },
            { label: "Author", value: row.author_name },
            { label: "Tag", value: row.tag ?? "—" },
            { label: "Published", value: row.published ? "Yes" : "No" },
            { label: "Published at", value: row.published_at ?? "—" },
          ]}
          activities={[]}
          onDismiss={() => setSelectedRowId(null)}
          openLabel="Edit post"
          primaryAction
          onOpenRecord={() => router.push(`/dashboard/blog/${row.id}`)}
          onDelete={() => setConfirmDelete(row.id)}
        />
      )}

      {selectedIds.size > 0 && (
        <BulkBar
          selectedCount={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          onDelete={() => setConfirmDelete("bulk")}
          deleting={deleting}
        />
      )}

      <DeleteDialog
        open={confirmDelete !== null}
        title={confirmDelete === "bulk" ? `Delete ${selectedIds.size} posts?` : "Delete this post?"}
        description={
          confirmDelete === "bulk" ? (
            `The ${selectedIds.size} selected posts will be removed${publishedInBulk ? ", and published ones taken off the website" : ""}.`
          ) : (
            <>
              <span className="font-[500] text-ink-soft">{toDelete?.title}</span> will be removed
              {toDelete?.published ? " and taken off the website" : ""}.
            </>
          )
        }
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

// ========================================================================
// Main page: tab-switching work areas
// ========================================================================

export default function CRMPage() {
  const searchParams = useSearchParams();

  const activeTab = parseDashboardTab(searchParams.get("tab"));

  return (
    <div className="space-y-6">
      {activeTab === "overview" && <Overview />}
      {activeTab === "form-submissions" && <FormSubmissionsArea />}
      {activeTab === "demos-created" && <DemosCreatedArea />}
      {activeTab === "solvia-requests" && <SolviaRequestsArea />}
      {activeTab === "blog-posts" && <BlogPostsArea />}
    </div>
  );
}

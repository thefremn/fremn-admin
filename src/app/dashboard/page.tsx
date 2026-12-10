"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DetailPanel } from "@/components/DetailPanel";
import { BulkBar } from "@/components/BulkBar";
import { DataTable } from "@/components/DataTable";
import { StatusTag } from "@/components/ui/status-tag";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteDialog } from "@/components/demos/DeleteDialog";
import { REQUEST_STATUSES, type RequestStatus, DEMO_STATUSES, type DemoStatus } from "@/lib/db/statuses";
import { supabaseAdmin } from "@/lib/supabase";
import type { Request, DemoLead } from "@/lib/db/types";
import type { SolviaRequest, BlogPost } from "@/types";
import { toast } from "sonner";
import { setStatus, removeRecord } from "@/app/actions/crm";

type WorkArea = "form-submissions" | "demos-created" | "solvia-requests" | "blog-posts";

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
    row.status === "new" ? <StatusTag variant="strong">New</StatusTag> : <StatusTag variant="neutral">{row.status.replace("_", " ")}</StatusTag> },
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
    row.published ? <StatusTag variant="strong">Published</StatusTag> : <StatusTag variant="neutral">Draft</StatusTag> },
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
      const res = await fetch(
        `/api/requests?status=${statusFilter ?? ""}&search=${encodeURIComponent(
          searchQuery,
        )}&page=${page}`,
      );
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
  }, [statusFilter, searchQuery, page]);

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
      for (const id of ids) {
        const result = await removeRecord({ table: "requests", id });
        if (!result.ok) {
          throw new Error(result.error);
        }
      }
      setData((ds) => ds.filter((d) => !ids.includes(d.id)));
      setSelectedRowId(null);
      setSelectedIds(new Set());
      setDeleteTarget(null);
      setDeleteDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete request");
    } finally {
      setDeletingId(null);
    }
  };

  const emptyStateText =
    data.length === 0
      ? statusFilter || searchQuery
        ? "No requests with this status."
        : "No form submissions yet."
      : "";

  const columns = [
    { key: "clinic_name", label: "NAME", isName: true, width: "260px" },
    { key: "contact_name", label: "CONTACT", isMeta: true, width: "160px" },
    { key: "specialty", label: "SPECIALTY", isMeta: true, width: "150px" },
    { key: "phone", label: "PHONE", isMeta: true, width: "140px" },
    { key: "email", label: "EMAIL", isMeta: true, width: "220px" },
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
      render: (row: Request) => {
        const isNew = row.status === "new";
        return (
          <select
            value={row.status}
            onChange={(e) => {
              e.stopPropagation();
              handleStatusChange(row.id, e.target.value as RequestStatus);
            }}
            onClick={(e) => e.stopPropagation()}
            className={`border-none bg-transparent px-1 py-0.5 whitespace-nowrap rounded-full text-[13px] leading-[18px] font-inter focus-visible:ring-0 focus-visible:border-transparent w-[150px] ${
              isNew ? "bg-primary text-on-primary" : "bg-surface-toggle text-ink-inactive"
            }`}
          >
            {REQUEST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end gap-4 mb-6">
        <input
          type="text"
          placeholder="Search clinic, contact, email or phone"
          className="ink-underline w-full max-w-[320px] font-inter text-[15px] font-[350] leading-[22px] tracking-[-0.15px] text-ink placeholder-ink-subtle focus:ring-0 focus:border-ink"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
        />
        {statusFilter !== null && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter(null);
              setPage(1);
            }}
            className="text-xs font-inter text-ink-inactive hover:text-ink underline underline-offset-4"
          >
            Clear filter
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="border border-hairline bg-canvas p-3 flex items-center gap-3 rounded-none text-sm font-inter text-ink mb-4"
        >
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => loadRequests()}
            className="text-ink-xs underline underline-offset-4 hover:text-ink-inactive transition-colors font-inter text-[13px] leading-[18px]"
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
            onSelectAll={handleSelectAll}
            onRowClick={handleRowClick}
            selectedRowId={selectedRowId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            emptyState={
              <EmptyState>
                <p>{emptyStateText}</p>
              </EmptyState>
            }
          />
          <div className="mt-4 flex items-center gap-3 text-[13px] font-dm-mono text-ink-inactive">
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
          onExportCSV={() => toast.success("CSV exported")}
          onMarkHandled={() => {
            toast.success("Marked as handled");
            setSelectedIds(new Set());
          }}
          onDelete={handleBulkDelete}
        />
      )}

      <DeleteDialog
        open={deleteDialogOpen}
        clinicName={deleteTarget?.clinicName ?? ""}
        count={deleteTarget ? (deleteTarget.id === 0 ? selectedIds.size : 1) : 0}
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
      const res = await fetch(
        `/api/demos?status=${statusFilter ?? ""}&search=${encodeURIComponent(
          searchQuery,
        )}&page=${page}`,
      );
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
  }, [statusFilter, searchQuery, page]);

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
      for (const id of ids) {
        const result = await removeRecord({ table: "demo_leads", id });
        if (!result.ok) {
          throw new Error(result.error);
        }
      }
      setData((ds) => ds.filter((d) => !ids.includes(d.id)));
      setSelectedRowId(null);
      setSelectedIds(new Set());
      setDeleteTarget(null);
      setDeleteDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete demo");
    } finally {
      setDeletingId(null);
    }
  };

  const emptyStateText =
    data.length === 0
      ? statusFilter || searchQuery
        ? "No demos with this status."
        : "No demos created yet."
      : "";

  return (
    <div className="space-y-6">
      <div className="flex items-end gap-4 mb-6">
        <input
          type="text"
          placeholder="Search clinic, doctor, city or phone"
          className="ink-underline w-full max-w-[320px] font-inter text-[15px] font-[350] leading-[22px] tracking-[-0.15px] text-ink placeholder-ink-subtle focus:ring-0 focus:border-ink"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
        />
        {statusFilter !== null && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter(null);
              setPage(1);
            }}
            className="text-xs font-inter text-ink-inactive hover:text-ink underline underline-offset-4"
          >
            Clear filter
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="border border-hairline bg-canvas p-3 flex items-center gap-3 rounded-none text-sm font-inter text-ink mb-4"
        >
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => loadDemos()}
            className="text-ink-xs underline underline-offset-4 hover:text-ink-inactive transition-colors font-inter text-[13px] leading-[18px]"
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
                key: "status",
                label: "STATUS",
                isStatus: true,
                width: "140px",
                render: (row: DemoLead) => {
                  const isNew = row.status === "new";
                  return (
                    <select
                      value={row.status}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleDemosStatusChange(
                          row.id,
                          e.target.value as DemoStatus,
                        );
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className={`border-none bg-transparent px-1 py-0.5 whitespace-nowrap rounded-full text-[13px] leading-[18px] font-inter focus-visible:ring-0 focus-visible:border-transparent w-[150px] ${
                        isNew ? "bg-primary text-on-primary" : "bg-surface-toggle text-ink-inactive"
                      }`}
                    >
                      {DEMO_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  );
                },
              },
            ] as never[]}
            data={data}
            selectedIds={selectedIds}
            onRowSelect={handleRowSelect}
            onSelectAll={handleSelectAll}
            onRowClick={handleRowClick}
            selectedRowId={selectedRowId}
            searchQuery={searchQuery}
            onSearchChange={() => {}}
            emptyState={
              <EmptyState>
                <p>{emptyStateText}</p>
              </EmptyState>
            }
          />
          <div className="mt-4 flex items-center gap-3 text-[13px] font-dm-mono text-ink-inactive">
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
          onExportCSV={() => toast.success("CSV exported")}
          onMarkHandled={() => {
            toast.success("Marked as handled");
            setSelectedIds(new Set());
          }}
          onDelete={handleBulkDelete}
        />
      )}

      <DeleteDialog
        open={deleteDialogOpen}
        clinicName={deleteTarget?.clinicName ?? ""}
        count={deleteTarget ? (deleteTarget.id === "0" ? selectedIds.size : 1) : 0}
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
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const [selectedRowId, setSelectedRowId] = useState<string | number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch("/api/solvia-requests")
      .then((r) => r.json())
      .then((rows: SolviaRequest[]) => {
        setData(rows);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load");
      });
  }, []);

  const filtered = data.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.source.toLowerCase().includes(q)
    );
  });

  const row = data.find((r) => r.id === selectedRowId);

  const handleRowClick = (row: SolviaRequest) => {
    setSelectedRowId(row.id);
  };

  return (
    <div className="space-y-6">
      <DataTable
        columns={SOLVIA_REQUESTS_COLUMNS as unknown as never[]}
        data={filtered}
        selectedIds={selectedIds}
        onRowSelect={(id, checked) => {
          setSelectedIds((prev) => {
            const next = new Set(prev);
            if (checked) next.add(id); else next.delete(id);
            return next;
          });
        }}
        onSelectAll={(checked) => {
          setSelectedIds(checked ? new Set(filtered.map((r) => r.id)) : new Set());
        }}
        onRowClick={handleRowClick}
        selectedRowId={selectedRowId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        emptyState={
          <EmptyState>
            No Solvia requests yet. New requests appear here as they come in.
          </EmptyState>
        }
      />
      {selectedRowId !== null && row && (
        <DetailPanel
          open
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
        />
      )}
      {selectedIds.size > 0 && (
        <BulkBar
          selectedCount={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          onExportCSV={() => toast.success("CSV exported")}
          onMarkHandled={() => {
            toast.success("Marked as handled");
            setSelectedIds(new Set());
          }}
        />
      )}
    </div>
  );
}

// ========================================================================
// Work area 4: Blog posts
// ========================================================================

function BlogPostsArea() {
  const [data, setData] = useState<BlogPost[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const [selectedRowId, setSelectedRowId] = useState<string | number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    supabaseAdmin
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data: rows, error }) => {
        if (error) { toast.error(error.message); return; }
        setData((rows ?? []) as BlogPost[]);
      });
  }, []);

  const filtered = data.filter((r) => {
    const q = searchQuery.toLowerCase();
    return r.title.toLowerCase().includes(q) || (r.author_name ?? "").toLowerCase().includes(q);
  });

  const handleRowClick = (row: BlogPost) => {
    setSelectedRowId(row.id);
  };

  const row = data.find((r) => r.id === selectedRowId);

  return (
    <div className="space-y-6">
      <DataTable
        columns={BLOG_POSTS_COLUMNS as unknown as never[]}
        data={filtered}
        selectedIds={selectedIds}
        onRowSelect={(id, checked) => {
          setSelectedIds((prev) => {
            const next = new Set(prev);
            if (checked) next.add(id); else next.delete(id);
            return next;
          });
        }}
        onSelectAll={(checked) => {
          setSelectedIds(checked ? new Set(filtered.map((r) => r.id)) : new Set());
        }}
        onRowClick={handleRowClick}
        selectedRowId={selectedRowId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        emptyState={
          <EmptyState>
            No blog posts scheduled. New posts appear here as they are created.
          </EmptyState>
        }
      />
      {selectedRowId !== null && row && (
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
          onOpenRecord={() => toast.success("Opening record")}
        />
      )}
      {selectedIds.size > 0 && (
        <BulkBar
          selectedCount={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          onExportCSV={() => toast.success("CSV exported")}
          onMarkHandled={() => {
            toast.success("Marked as handled");
            setSelectedIds(new Set());
          }}
        />
      )}
    </div>
  );
}

// ========================================================================
// Main page: tab-switching work areas
// ========================================================================

export default function CRMPage() {
  const searchParams = useSearchParams();

  const tabParam = (searchParams.get("tab") as WorkArea) ?? "form-submissions";
  const activeTab: WorkArea = ["form-submissions", "demos-created", "solvia-requests", "blog-posts"].includes(tabParam)
    ? tabParam
    : "form-submissions";

  return (
    <div className="space-y-6">
      {activeTab === "form-submissions" && <FormSubmissionsArea />}
      {activeTab === "demos-created" && <DemosCreatedArea />}
      {activeTab === "solvia-requests" && <SolviaRequestsArea />}
      {activeTab === "blog-posts" && <BlogPostsArea />}
    </div>
  );
}

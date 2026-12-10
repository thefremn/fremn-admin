"use client";

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";
import { CRMShell } from "@/components/CRMShell";
import type { DemoLead, DemoStatus } from "@/lib/db/types";
import { DataTable } from "@/components/demos/DataTable";
import { DetailPanel } from "@/components/demos/DetailPanel";
import { BulkBar } from "@/components/demos/BulkBar";
import { DeleteDialog } from "@/components/demos/DeleteDialog";
import { ErrorLine } from "@/components/demos/ErrorLine";
import { DemoSkeleton } from "@/components/demos/DemoSkeleton";
import { SearchField } from "@/components/demos/SearchField";
import { setStatus, removeRecord } from "@/app/actions/crm";

const STATUS_LABELS: Record<DemoStatus, string> = {
  new: "New",
  contacted: "Contacted",
  demo_scheduled: "Demo scheduled",
  demo_done: "Demo done",
  converted: "Converted",
  lost: "Lost",
};

const ONE_WEEK_AGO = Date.now() - 7 * 24 * 60 * 60 * 1000;

const TABS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "demo_scheduled", label: "Demo scheduled" },
  { key: "demo_done", label: "Demo done" },
  { key: "converted", label: "Converted" },
  { key: "lost", label: "Lost" },
];

interface DemosApiResponse {
  demos: DemoLead[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<string, number>;
}

export default function DemosPage() {
  const [demos, setDemos] = useState<DemoLead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<DemoStatus | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    clinicName: string;
  } | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [focusStatus, setFocusStatus] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const onFocusStatusComplete = useCallback(() => setFocusStatus(false), []);

  const demoById = useCallback(
    (id: string) => demos.find((d) => d.id === id),
    [demos],
  );
  const selectedDemo = demoById(openId ?? "");

  // Tab badge counts come from the server (accurate across all pages).
  const counts = useMemo<Record<string, number>>(() => {
    const c: Record<string, number> = { total };
    TABS.forEach((t) => {
      if (t.key === "all") return;
      c[t.key] = demos.filter((d) => d.status === t.key).length;
    });
    return c;
  }, [demos, total]);

  const activeTab = useMemo(() => {
    if (statusFilter === null) return "all";
    return TABS.find((t) => t.key === statusFilter)?.key ?? "all";
  }, [statusFilter]);

  const loadDemos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/demos?status=${statusFilter ?? ""}&search=${encodeURIComponent(
          search,
        )}&page=${page}`,
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string };
        throw new Error(body?.error ?? `Failed to load demos (${res.status})`);
      }
      const result = (await res.json()) as DemosApiResponse;
      setDemos(result.demos);
      setTotal(result.total);
      setPage(result.page);
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demos");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  // Data fetch on mount / when filters change.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDemos();
  }, [loadDemos]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).closest("[contenteditable]") ||
        (e.target as HTMLElement).closest("select")
      ) {
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") {
        setOpenId(null);
        setDeleteDialogOpen(false);
        setDeleteTarget(null);
        setSelectedIds(new Set());
      }
      if ((e.key === "e" || e.key === "E") && openId !== null) {
        e.preventDefault();
        setFocusStatus(true);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [openId, searchRef]);

  const handleStatusChange = async (id: string, status: DemoStatus) => {
    const demo = demoById(id);
    if (!demo || demo.status === status || updatingId !== null) return;
    const prev = demo.status;
    setDemos((ds) => ds.map((d) => (d.id === id ? { ...d, status } : d)));
    setUpdatingId(id);
    setError(null);
    try {
      const result = await setStatus({ table: "demo_leads", id, status });
      if (!result.ok) {
        throw new Error(result.error);
      }
      toast.success(`Marked as ${STATUS_LABELS[status]}`);
    } catch (err) {
      setDemos((ds) =>
        ds.map((d) => (d.id === id ? { ...d, status: prev } : d)),
      );
      setError(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRowSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(
      checked ? new Set(demos.map((d) => d.id)) : new Set(),
    );
  };

  const handleBulkMark = async (status: DemoStatus) => {
    if (selectedIds.size === 0) return;
    for (const id of selectedIds) {
      await handleStatusChange(id, status);
    }
    setSelectedIds(new Set());
    toast.success(
      `Marked ${selectedIds.size} demo${selectedIds.size > 1 ? "s" : ""}`,
    );
  };

  const handleOpenDelete = () => {
    if (!selectedDemo || openId === null) return;
    setDeleteTarget({ id: selectedDemo.id, clinicName: selectedDemo.clinic_name });
    setDeleteDialogOpen(true);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteTarget({ id: "0", clinicName: `${selectedIds.size} selected demos` });
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const ids =
      deleteTarget.id === "0" ? [...selectedIds] : [deleteTarget.id];
    setDeletingId(ids[0]);
    try {
      for (const id of ids) {
        const result = await removeRecord({ table: "demo_leads", id });
        if (!result.ok) {
          throw new Error(result.error);
        }
      }
      setDemos((ds) => ds.filter((d) => !ids.includes(d.id)));
      setOpenId(null);
      setSelectedIds(new Set());
      setDeleteTarget(null);
      setDeleteDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete demo");
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCSV = () => {
    const rows = selectedIds.size > 0
      ? demos.filter((d) => selectedIds.has(d.id))
      : selectedDemo
        ? [selectedDemo]
        : [];
    if (rows.length === 0) return;
    const headers = [
      "Clinic",
      "Doctor",
      "City",
      "Phone",
      "Consent",
      "Status",
      "Received",
    ];
    const csv = [
      headers.join(","),
      ...rows.map((d) => [
        `"${(d.clinic_name ?? "").replace(/"/g, '""')}"`,
        `"${(d.doctor_name ?? "").replace(/"/g, '""')}"`,
        `"${(d.location_city ?? "").replace(/"/g, '""')}"`,
        `"${d.phone ?? ""}"`,
        d.consent ? "Yes" : "No",
        STATUS_LABELS[d.status],
        `"${d.created_at ?? ""}"`,
      ].join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const today = new Date().toISOString().slice(0, 10);
    a.download = `demos-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const emptyStateText =
    demos.length === 0
      ? statusFilter || search
        ? "No demos with this status."
        : "No demos yet. Demo requests from the website appear here."
      : "";

  const figures = {
    "total-demos": {
      label: "Total demos",
      value: total,
      note: "All demo requests",
    },
    "new-this-week": {
      label: "New this week",
      value: demos.filter(
        (d) => new Date(d.created_at).getTime() >= ONE_WEEK_AGO,
      ).length,
      note: "Received in the last 7 days",
    },
    "demo-scheduled": {
      label: "Demo scheduled",
      value: demos.filter((d) => d.status === "demo_scheduled").length,
      note: "Awaiting a booked slot",
    },
    converted: {
      label: "Converted",
      value: demos.filter((d) => d.status === "converted").length,
      note: "Turned into customers",
    },
  } as const;

  const tabs = TABS.map((t) => ({
    key: t.key,
    label: t.label,
    count: t.key === "all" ? total : (counts[t.key] ?? 0),
  }));

  return (
    <div className="bg-canvas min-h-screen">
      <CRMShell
        figures={Object.values(figures)}
        tabs={tabs}
        activeKey={activeTab}
        onTabChange={(key) => {
          const st = key === "all" ? null : (key as DemoStatus);
          setStatusFilter(st);
          setPage(1);
          setSearch("");
        }}
      >
        <div className="mb-6">
          <SearchField
            ref={searchRef}
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
          />
        </div>

        {error && <ErrorLine message={error} onRetry={() => loadDemos()} />}

        {loading ? (
          <DemoSkeleton />
        ) : error ? null : demos.length === 0 ? (
          <EmptyState>
            <p>{emptyStateText}</p>
          </EmptyState>
        ) : (
          <>
            <DataTable
              demos={demos}
              selectedId={openId}
              selectedIds={selectedIds}
              onSelect={setOpenId}
              onRowSelect={handleRowSelect}
              onSelectAll={handleSelectAll}
              onStatusChange={handleStatusChange}
              updatingId={updatingId}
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
                disabled={demos.length < 50 || loading}
                className="px-2 py-1 rounded-none hover:bg-surface-toggle"
              >
                Next
              </button>
              <span className="mx-2">of {Math.ceil(total / 50)}</span>
            </div>
          </>
        )}

        {selectedDemo && (
          <DetailPanel
            demo={selectedDemo}
            open={openId !== null}
            onClose={() => setOpenId(null)}
            onStatusChange={(status) => {
              if (openId !== null) handleStatusChange(openId, status);
            }}
            updating={updatingId === openId}
            onDelete={handleOpenDelete}
            focusStatus={focusStatus}
            onFocusStatusComplete={onFocusStatusComplete}
          />
        )}
      </CRMShell>

      {openId !== null || selectedIds.size > 0 ? (
        <BulkBar
          count={selectedIds.size > 0 ? selectedIds.size : openId !== null ? 1 : 0}
          onClear={() => setSelectedIds(new Set())}
          onExport={handleExportCSV}
          onMarkStatus={handleBulkMark}
          onDelete={
            selectedIds.size > 0 ? handleBulkDelete : handleOpenDelete
          }
          marking={updatingId !== null}
          deleting={deletingId !== null}
        />
      ) : null}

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

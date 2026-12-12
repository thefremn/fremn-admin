"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, Pencil } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CrmButton } from "@/components/ui/crm-button";
import { StatusTag } from "@/components/ui/status-tag";
import { RowEditButton } from "@/components/RowEditButton";
import { DeleteDialog } from "@/components/DeleteDialog";
import { DataTable } from "@/components/DataTable";
import { EmptyState } from "@/components/ui/empty-state";
import { BulkBar } from "@/components/BulkBar";
import { CRMShell } from "@/components/CRMShell";
import { toast } from "sonner";
import { bulkRemove, getBlogCounts } from "@/app/actions/blog";

interface BlogPostRow {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  tag: string | null;
  read_time_minutes: number | null;
  author_name: string;
  author_bio: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

const DEFAULT_STATS = {
  total: 0,
  published: 0,
  draft: 0,
  last30: 0,
};

export default function BlogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [filter, setFilter] = useState<"all" | "published" | "draft">(
    ((searchParams.get("filter") ?? "") as "all" | "published" | "draft") || "all",
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [data, setData] = useState<BlogPostRow[]>([]);
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({ all: 0, published: 0, draft: 0 });
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const row = data.find((p) => p.id === selectedRowId);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/blog?published=${
          filter === "all" ? "" : filter === "published" ? "true" : "false"
        }&search=${encodeURIComponent(searchQuery)}&page=1`,
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string };
        throw new Error(body?.error ?? `Failed to load posts (${res.status})`);
      }
      const result = (await res.json()) as { posts: BlogPostRow[]; total: number };
      setData(result.posts || []);

      const countsRes = await getBlogCounts();
      if (countsRes.ok) {
        const { all, published, draft } = countsRes.counts;
        setCounts({ all, published, draft });
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const last30 = (result.posts || []).filter(
          (p) => p.published_at && new Date(p.published_at) >= thirtyDaysAgo,
        ).length;
        setStats({ total: all, published, draft, last30 });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load posts");
    } finally {
      setLoading(false);
    }
  }, [filter, searchQuery]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ignore when typing inside an input/textarea
      if (e.target && (e.target as HTMLElement).closest("input,textarea,select")) return;
      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        router.push("/dashboard/blog/new");
      }
      // E edits the post open in the detail section.
      if ((e.key === "e" || e.key === "E") && selectedRowId !== null) {
        e.preventDefault();
        router.push(`/dashboard/blog/${selectedRowId}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, selectedRowId]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (filter !== "all") url.searchParams.set("filter", filter);
    else url.searchParams.delete("filter");
    if (searchQuery) url.searchParams.set("search", searchQuery);
    else url.searchParams.delete("search");
    window.history.replaceState({}, "", url.toString());
  }, [filter, searchQuery]);

  const handleRowClick = (row: BlogPostRow) => {
    setSelectedRowId(row.id);
  };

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
    setSelectedIds(checked ? new Set(data.map((p) => p.id)) : new Set());
  };

  const handlePublish = async (id: number, published: boolean) => {
    setError(null);
    try {
      const res = await fetch(`/api/blog/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string };
        throw new Error(body?.error ?? "Failed to update publish status");
      }
      const updated = await res.json();
      setData((ds) => ds.map((p) => (p.id === id ? { ...p, ...updated } : p)));
      setSelectedRowId(null);
      toast.success(published ? "Post published" : "Post unpublished");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update post");
    }
  };

  // Which delete is awaiting confirmation: the open post, or the selection.
  const [confirmDelete, setConfirmDelete] = useState<null | "single" | "bulk">(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!row) return;
    setError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/blog/${row.id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string };
        throw new Error(body?.error ?? "Failed to delete post");
      }
      setData((ds) => ds.filter((p) => p.id !== row.id));
      setSelectedRowId(null);
      setSelectedIds(new Set());
      toast.success("Post deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete post");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setDeleting(true);
    try {
      const res = await bulkRemove(ids);
      if (!res.ok) {
        throw new Error(res.formError || "Bulk delete failed");
      }
      setData((ds) => ds.filter((p) => !ids.includes(p.id)));
      setSelectedIds(new Set());
      toast.success("Posts deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk delete failed");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const relativeTime = (iso: string | null) => {
    if (!iso) return "—";
    const d = new Date(iso);
    const now = new Date();
    const secs = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (secs < 60) return "just now";
    const mins = Math.floor(secs / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };

  const columns = [
    {
      key: "title",
      label: "TITLE",
      isName: true,
      width: "300px",
      render: (row: BlogPostRow) => row.title,
    },
    {
      key: "tag",
      label: "TAG",
      isMeta: true,
      width: "120px",
      render: (row: BlogPostRow) => row.tag ?? "—",
    },
    {
      key: "author_name",
      label: "AUTHOR",
      isMeta: true,
      width: "160px",
      render: (row: BlogPostRow) => row.author_name,
    },
    {
      key: "read_time_minutes",
      label: "READ TIME",
      isMeta: true,
      width: "100px",
      render: (row: BlogPostRow) => `${row.read_time_minutes ?? "—"} min`,
    },
    {
      key: "published",
      label: "STATUS",
      isStatus: true,
      width: "130px",
      render: (row: BlogPostRow) => (
        <StatusTag status={row.published ? "published" : "draft"} />
      ),
    },
    {
      key: "updated_at",
      label: "UPDATED",
      isMeta: true,
      width: "150px",
      render: (row: BlogPostRow) => (
        <span className="font-sans tabular-nums text-[13px] leading-[18px] tracking-normal text-ink group-hover:text-accent accent-link">
          {relativeTime(row.updated_at)}
        </span>
      ),
    },
    {
      key: "actions",
      label: "",
      width: "100px",
      render: (row: BlogPostRow) => <RowEditButton href={`/dashboard/blog/${row.id}`} />,
    },
  ];

  const emptyStateText =
    data.length === 0
      ? (filter !== "all" || searchQuery) ? "No posts with this filter." : "No blog posts yet."
      : "";

  return (
    <CRMShell
      tabs={[
        { key: "all", label: "All", count: counts.all },
        { key: "published", label: "Published", count: counts.published },
        { key: "draft", label: "Draft", count: counts.draft },
      ]}
      activeTab={filter}
      onTabChange={(key) => setFilter(key as "all" | "published" | "draft")}
    >
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-end gap-4">
            <CrmButton
              variant="pill-dark"
              onClick={() => router.push("/dashboard/blog/new")}
              className="gap-2 px-5"
            >
              <ArrowRight size={14} />
              New post
            </CrmButton>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search title, slug, tag"
              className="ink-underline w-full max-w-[320px] font-sans text-[15px] leading-[22px] tracking-[-0.15px]"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
            />
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-none border border-hairline bg-canvas p-3 flex items-center gap-3 text-sm font-sans text-ink mb-4">
            <p className="flex-1">{error}</p>
            <button
              type="button"
              onClick={load}
              className="text-ink-inactive underline underline-offset-4 hover:text-ink transition-colors font-sans text-[13px] leading-[18px]"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin w-8 h-8 text-ink" />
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
              emptyState={
                <EmptyState>
                  <p>{emptyStateText}</p>
                </EmptyState>
              }
            />
            <div className="mt-4 flex items-center gap-3 text-[13px] font-sans tabular-nums text-ink-inactive">
              <span>Page 1</span>
              <span className="mx-2">of {Math.ceil(stats.total / 50)}</span>
            </div>
          </>
        )}

        {selectedIds.size > 0 && (
          <BulkBar
            selectedCount={selectedIds.size}
            onClear={() => setSelectedIds(new Set())}
            onDelete={() => setConfirmDelete("bulk")}
          />
        )}

        {row && (
          <div className="max-w-3xl w-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-sans text-[32px] font-[600] leading-[38px] tracking-[-1px] text-ink-soft">
                {row.title}
              </h2>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    window.open(`/preview/${row.slug}`, "_blank");
                  }}
                  className="gap-2 px-3"
                >
                  Preview
                </Button>
                <CrmButton
                  variant="pill-dark"
                  onClick={() => router.push(`/dashboard/blog/${row.id}`)}
                  className="gap-2 px-4 h-9"
                  title="Edit post (E)"
                >
                  <Pencil size={14} className="shrink-0" />
                  Edit
                </CrmButton>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm font-sans text-ink-muted">
              <div>
                <p className="text-xs font-sans tabular-nums uppercase tracking-wider">Status</p>
                <p><StatusTag status={row.published ? "published" : "draft"} /></p>
              </div>
              <div>
                <p className="text-xs font-sans tabular-nums uppercase tracking-wider">Tag</p>
                <p>{row.tag ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs font-sans tabular-nums uppercase tracking-wider">Author</p>
                <p>{row.author_name}</p>
              </div>
              <div>
                <p className="text-xs font-sans tabular-nums uppercase tracking-wider">Read time</p>
                <p>{row.read_time_minutes ?? "—"} min</p>
              </div>
              <div>
                <p className="text-xs font-sans tabular-nums uppercase tracking-wider">Updated</p>
                <p>{new Date(row.updated_at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
              </div>
              <div>
                <p className="text-xs font-sans tabular-nums uppercase tracking-wider">Slug</p>
                <p className="font-sans tabular-nums text-xs">{row.slug}</p>
              </div>
            </div>
            <div className="border-t border-hairline pt-4">
              <p className="text-xs font-sans tabular-nums uppercase tracking-wider">Excerpt</p>
              <p className="text-ink">{row.excerpt}</p>
            </div>
            <div className="flex items-end gap-3">
              <Button
                variant="ghost"
                onClick={() => handlePublish(row.id, !row.published)}
                className="px-4"
              >
                {row.published ? "Unpublish" : "Publish"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setConfirmDelete("single")}
                className="px-4"
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </div>
      <DeleteDialog
        open={confirmDelete !== null}
        title={confirmDelete === "bulk" ? `Delete ${selectedIds.size} posts?` : "Delete this post?"}
        description={
          confirmDelete === "bulk" ? (
            `The ${selectedIds.size} selected posts will be removed.`
          ) : (
            <>
              <span className="font-[500] text-ink-soft">{row?.title}</span> will be removed
              {row?.published ? " and taken off the website" : ""}.
            </>
          )
        }
        loading={deleting}
        onConfirm={confirmDelete === "bulk" ? handleBulkDelete : handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </CRMShell>
  );
}

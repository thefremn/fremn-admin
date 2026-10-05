"use client";

import { Fragment, useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEAD_STATUSES, type LeadStatus, type SolviaRequest } from "@/types";
import { toast } from "sonner";

const STATUS_META: Record<LeadStatus, { label: string; className: string }> = {
  new: { label: "New", className: "bg-[rgba(30,107,255,0.1)] text-blue border-[rgba(30,107,255,0.25)]" },
  contacted: { label: "Contacted", className: "bg-[rgba(91,192,235,0.1)] text-cyan border-[rgba(91,192,235,0.25)]" },
  in_progress: { label: "In Progress", className: "bg-[rgba(251,191,36,0.1)] text-warning border-[rgba(251,191,36,0.25)]" },
  resolved: { label: "Resolved", className: "bg-[rgba(74,222,128,0.1)] text-success border-[rgba(74,222,128,0.25)]" },
  closed: { label: "Closed", className: "bg-[rgba(107,122,153,0.1)] text-muted-text border-[rgba(107,122,153,0.25)]" },
  spam: { label: "Spam", className: "bg-[rgba(248,113,113,0.1)] text-danger border-[rgba(248,113,113,0.25)]" },
};

function exportCSV(rows: SolviaRequest[]) {
  const headers = ["Name", "Status", "Organization", "Email", "Phone", "Source", "Message", "Date"];
  const csv = [
    headers.join(","),
    ...rows.map((r) => [
      r.name,
      STATUS_META[r.status].label,
      r.organization ?? "",
      r.email,
      r.phone,
      r.source,
      `"${r.message.replace(/"/g, "'")}"`,
      new Date(r.created_at).toLocaleDateString("en-IN"),
    ].join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "fremn-solvia-requests.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function SolviaPage() {
  const [requests, setRequests] = useState<SolviaRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [weekCount, setWeekCount] = useState(0);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await fetch("/api/solvia-requests");
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error ?? `Request failed (${res.status})`);
        }
        const rows = ((await res.json()) as SolviaRequest[]).map((r) => ({
          ...r,
          status: LEAD_STATUSES.includes(r.status) ? r.status : "new",
        }));
        setRequests(rows);
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        setWeekCount(rows.filter((r) => new Date(r.created_at) >= weekAgo).length);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load solvia requests");
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const updateStatus = async (req: SolviaRequest, status: LeadStatus) => {
    if (req.status === status || updatingId !== null) return;
    const prev = req.status;
    setRequests((ls) => ls.map((l) => (l.id === req.id ? { ...l, status } : l)));
    setUpdatingId(req.id);
    try {
      const res = await fetch("/api/solvia-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: req.id, status }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? `Update failed (${res.status})`);
      }
      toast.success(`Marked as ${STATUS_META[status].label}`);
    } catch (err) {
      setRequests((ls) => ls.map((l) => (l.id === req.id ? { ...l, status: prev } : l)));
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between mb-6 gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="inline-flex gap-2 items-center bg-surface border border-[rgba(255,255,255,0.06)] rounded-xl px-3 sm:px-4 py-2">
            <span className="text-xs text-muted-text">Total</span>
            <span className="text-sm font-display font-bold text-primary-text">{requests.length}</span>
          </div>
          <div className="inline-flex gap-2 items-center bg-surface border border-[rgba(255,255,255,0.06)] rounded-xl px-3 sm:px-4 py-2">
            <span className="text-xs text-muted-text">This Week</span>
            <span className="text-sm font-display font-bold text-success">{weekCount}</span>
          </div>
        </div>
        <Button
          variant="ghost"
          onClick={() => exportCSV(requests)}
          disabled={requests.length === 0}
          className="gap-2 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.07)] text-muted-text hover:text-primary-text shrink-0"
        >
          <Download size={16} />
          <span className="hidden sm:inline">Export CSV</span>
          <span className="sm:hidden">Export</span>
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin w-8 h-8 text-blue" />
        </div>
      ) : (
        <div className="bg-surface border border-[rgba(255,255,255,0.06)] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <Table className="min-w-[600px]">
              <TableHeader>
                <TableRow className="border-[rgba(255,255,255,0.06)] hover:bg-transparent">
                  <TableHead className="text-muted-text">Name</TableHead>
                  <TableHead className="text-muted-text">Status</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Organization</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Email</TableHead>
                  <TableHead className="text-muted-text hidden lg:table-cell">Phone</TableHead>
                  <TableHead className="text-muted-text hidden md:table-cell">Source</TableHead>
                  <TableHead className="text-muted-text hidden md:table-cell">Message</TableHead>
                  <TableHead className="text-muted-text">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-text py-10">
                      No solvia requests yet.
                    </TableCell>
                  </TableRow>
                ) : requests.map((req) => (
                  <Fragment key={req.id}>
                    <TableRow
                      className="border-[rgba(255,255,255,0.04)] cursor-pointer"
                      onClick={() => setExpandedId(expandedId === req.id ? null : req.id)}
                    >
                      <TableCell className="text-primary-text font-medium max-w-[120px] truncate">{req.name}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Select
                          value={req.status}
                          onValueChange={(v) => updateStatus(req, v as LeadStatus)}
                          disabled={updatingId === req.id}
                        >
                          <SelectTrigger size="sm" className={`text-xs border ${STATUS_META[req.status].className}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-[#131720] border-[rgba(255,255,255,0.08)]">
                            {LEAD_STATUSES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {STATUS_META[s].label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-muted-text text-sm hidden sm:table-cell max-w-[140px] truncate">{req.organization ?? "—"}</TableCell>
                      <TableCell className="text-muted-text text-sm hidden sm:table-cell max-w-[140px] truncate">{req.email}</TableCell>
                      <TableCell className="text-muted-text text-sm hidden lg:table-cell">{req.phone}</TableCell>
                      <TableCell className="text-muted-text text-sm hidden md:table-cell">{req.source}</TableCell>
                      <TableCell
                        className="text-muted-text text-sm hidden md:table-cell max-w-[140px] truncate"
                        title={req.message}
                      >
                        {req.message.length > 60 ? req.message.slice(0, 60) + "…" : req.message}
                      </TableCell>
                      <TableCell className="text-muted-text text-sm whitespace-nowrap">
                        {new Date(req.created_at).toLocaleDateString("en-IN")}
                      </TableCell>
                    </TableRow>
                    {expandedId === req.id && (
                      <TableRow className="border-0">
                        <TableCell colSpan={8} className="p-0">
                          <div className="bg-[rgba(30,107,255,0.04)] border-t border-[rgba(255,255,255,0.04)] px-4 sm:px-6 py-4 text-sm text-muted-text space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              <div><span className="text-xs text-muted-text block mb-0.5">Organization</span><span className="text-primary-text">{req.organization ?? "—"}</span></div>
                              <div><span className="text-xs text-muted-text block mb-0.5">Phone</span><span className="text-primary-text">{req.phone}</span></div>
                              <div><span className="text-xs text-muted-text block mb-0.5">Email</span><span className="text-primary-text break-all">{req.email}</span></div>
                              <div><span className="text-xs text-muted-text block mb-0.5">Source</span><span className="text-primary-text">{req.source}</span></div>
                            </div>
                            <div>
                              <p className="text-xs text-muted-text mb-0.5">Message</p>
                              <p className="text-primary-text">{req.message}</p>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}

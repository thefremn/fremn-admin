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
import { supabaseAdmin } from "@/lib/supabase";
import type { PilotRequest } from "@/types";
import { toast } from "sonner";

function exportCSV(rows: PilotRequest[]) {
  const headers = ["Clinic", "Specialty", "Contact", "Phone", "Email", "Note", "Date"];
  const csv = [
    headers.join(","),
    ...rows.map((r) => [
      r.clinic_name,
      r.specialty ?? "",
      r.contact_name,
      r.phone,
      r.email,
      `"${(r.automation_note ?? "").replace(/"/g, "'")}"`,
      new Date(r.created_at).toLocaleDateString("en-IN"),
    ].join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "fremn-leads.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<PilotRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [weekCount, setWeekCount] = useState(0);

  useEffect(() => {
    const fetchLeads = async () => {
      const { data, error } = await supabaseAdmin
        .from("requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        toast.error(error.message);
      } else {
        const rows = (data ?? []) as PilotRequest[];
        setLeads(rows);
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        setWeekCount(rows.filter((r) => new Date(r.created_at) >= weekAgo).length);
      }
      setLoading(false);
    };
    fetchLeads();
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between mb-6 gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="inline-flex gap-2 items-center bg-surface border border-[rgba(255,255,255,0.06)] rounded-xl px-3 sm:px-4 py-2">
            <span className="text-xs text-muted-text">Total</span>
            <span className="text-sm font-display font-bold text-primary-text">{leads.length}</span>
          </div>
          <div className="inline-flex gap-2 items-center bg-surface border border-[rgba(255,255,255,0.06)] rounded-xl px-3 sm:px-4 py-2">
            <span className="text-xs text-muted-text">This Week</span>
            <span className="text-sm font-display font-bold text-success">{weekCount}</span>
          </div>
        </div>
        <Button
          variant="ghost"
          onClick={() => exportCSV(leads)}
          disabled={leads.length === 0}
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
                  <TableHead className="text-muted-text">Clinic</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Specialty</TableHead>
                  <TableHead className="text-muted-text hidden md:table-cell">Contact</TableHead>
                  <TableHead className="text-muted-text hidden lg:table-cell">Phone</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Email</TableHead>
                  <TableHead className="text-muted-text hidden md:table-cell">Note</TableHead>
                  <TableHead className="text-muted-text">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-text py-10">
                      No pilot requests yet.
                    </TableCell>
                  </TableRow>
                ) : leads.map((lead) => (
                  <Fragment key={lead.id}>
                    <TableRow
                      className="border-[rgba(255,255,255,0.04)] cursor-pointer"
                      onClick={() => setExpandedId(expandedId === lead.id ? null : lead.id)}
                    >
                      <TableCell className="text-primary-text font-medium max-w-[120px] truncate">{lead.clinic_name}</TableCell>
                      <TableCell className="text-muted-text text-sm hidden sm:table-cell">{lead.specialty ?? "—"}</TableCell>
                      <TableCell className="text-muted-text text-sm hidden md:table-cell">{lead.contact_name}</TableCell>
                      <TableCell className="text-muted-text text-sm hidden lg:table-cell">{lead.phone}</TableCell>
                      <TableCell className="text-muted-text text-sm hidden sm:table-cell max-w-[140px] truncate">{lead.email}</TableCell>
                      <TableCell
                        className="text-muted-text text-sm hidden md:table-cell max-w-[140px] truncate"
                        title={lead.automation_note ?? ""}
                      >
                        {lead.automation_note
                          ? lead.automation_note.length > 60
                            ? lead.automation_note.slice(0, 60) + "…"
                            : lead.automation_note
                          : "—"}
                      </TableCell>
                      <TableCell className="text-muted-text text-sm whitespace-nowrap">
                        {new Date(lead.created_at).toLocaleDateString("en-IN")}
                      </TableCell>
                    </TableRow>
                    {expandedId === lead.id && (
                      <TableRow className="border-0">
                        <TableCell colSpan={7} className="p-0">
                          <div className="bg-[rgba(30,107,255,0.04)] border-t border-[rgba(255,255,255,0.04)] px-4 sm:px-6 py-4 text-sm text-muted-text space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              <div><span className="text-xs text-muted-text block mb-0.5">Contact</span><span className="text-primary-text">{lead.contact_name}</span></div>
                              <div><span className="text-xs text-muted-text block mb-0.5">Phone</span><span className="text-primary-text">{lead.phone}</span></div>
                              <div><span className="text-xs text-muted-text block mb-0.5">Email</span><span className="text-primary-text break-all">{lead.email}</span></div>
                            </div>
                            {lead.automation_note && (
                              <div>
                                <p className="text-xs text-muted-text mb-0.5">Automation Note</p>
                                <p className="text-primary-text">{lead.automation_note}</p>
                              </div>
                            )}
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

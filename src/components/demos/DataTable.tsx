"use client";

import { useCallback } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import type { DemoLead, DemoStatus } from "@/lib/db/types";
import { DEMO_STATUSES } from "@/lib/db/statuses";
import { StatusSelect } from "@/components/ui/status-select";
import { ContactActions } from "@/components/ContactActions";

interface DataTableProps {
  demos: DemoLead[];
  selectedId: string | null;
  selectedIds: Set<string>;
  onSelect: (id: string) => void;
  onRowSelect: (id: string, checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  onStatusChange: (id: string, status: DemoStatus) => void;
  updatingId: string | null;
}

const STATUS_LABELS: Record<DemoStatus, string> = {
  new: "New",
  contacted: "Contacted",
  demo_scheduled: "Demo scheduled",
  demo_done: "Demo done",
  converted: "Converted",
  lost: "Lost",
};

function relativeTime(createdAt: string): string {
  const seconds = Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`;
  return `${Math.floor(months / 12)} yr ago`;
}


export function DataTable({
  demos,
  selectedId,
  selectedIds,
  onSelect,
  onRowSelect,
  onSelectAll,
  onStatusChange,
  updatingId,
}: DataTableProps) {
  const hasSelection = selectedIds.size > 0;
  const allSelected = demos.length > 0 && demos.every((d) => selectedIds.has(d.id));

  const copyPhone = useCallback(
    (phone: string, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      navigator.clipboard.writeText(phone);
      toast.success("Copied to clipboard");
    },
    [],
  );

  if (demos.length === 0) return null;

  return (
    <div className="overflow-x-auto border-t border-hairline">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="text-[12px] font-sans tabular-nums font-[400] leading-[18px] tracking-[1.2px] text-ink-eyebrow uppercase border-b border-hairline">
            {hasSelection && (
              <th className="h-[56px] px-4 pb-[10px] text-center">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={onSelectAll}
                  aria-label="Select all"
                />
              </th>
            )}
            <th className="h-[56px] px-4 pb-[10px]">Clinic &amp; doctor</th>
            <th className="h-[56px] px-4 pb-[10px]">City</th>
            <th className="h-[56px] px-4 pb-[10px]">Phone</th>
            <th className="h-[56px] px-4 pb-[10px]">Reach out</th>
            <th className="h-[56px] px-4 pb-[10px]">Consent</th>
            <th className="h-[56px] px-4 pb-[10px]">Status</th>
            <th className="h-[56px] px-4 pb-[10px] text-right">Received</th>
          </tr>
        </thead>
        <tbody>
          {demos.map((demo) => {
            const id = demo.id;
            const isOpen = selectedId === id;
            const isChecked = selectedIds.has(id);
            const isUpdating = updatingId === id;
            const absolute = new Date(demo.created_at).toLocaleString(
              "en-GB",
              {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              },
            );
            return (
              <tr
                key={id}
                className={`group cursor-pointer border-b border-hairline transition-colors ${
                  isOpen ? "surface-track row-open" : ""
                }`}
                onClick={() => onSelect(id)}
              >
                {hasSelection && (
                  <td className="h-[56px] px-4 text-center">
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={(checked) => {
                        onRowSelect(id, checked);
                      }}
                     
                    />
                  </td>
                )}
                <td className="h-[56px] px-4 align-middle whitespace-normal" onClick={(e) => e.stopPropagation()}>
                  <div className="font-sans text-[16px] leading-[22px] tracking-[-0.2px] text-ink font-[350]">
                    {demo.clinic_name}
                  </div>
                  <div className="font-sans text-[14px] leading-[20px] tracking-[-0.1px] text-ink-muted mt-0.5">
                    {demo.doctor_name}
                  </div>
                </td>
                <td className="h-[56px] px-4 align-middle text-left">
                  <span className="font-sans text-[15px] leading-[22px] text-ink">
                    {demo.location_city}
                  </span>
                </td>
                <td className="h-[56px] px-4 align-middle text-left">
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${demo.phone}`}
                      className="font-sans text-[15px] leading-[22px] text-ink underline underline-offset-4 hover:text-ink-inactive"
                    >
                      {demo.phone}
                    </a>
                    <button
                      type="button"
                      onClick={(e) => copyPhone(demo.phone, e)}
                      aria-label="Copy phone number"
                      className="p-1 text-ink-inactive hover:text-ink transition-colors"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </td>
                <td className="h-[56px] px-4 align-middle text-left">
                  <ContactActions phone={demo.phone} name={demo.doctor_name || demo.clinic_name} size="sm" />
                </td>
                <td className="h-[56px] px-4 align-middle text-left">
                  <span className="font-sans text-[15px] leading-[22px] text-ink">
                    {demo.consent ? "Yes" : "No"}
                  </span>
                </td>
                <td
                  className="h-[56px] px-4 align-middle text-left"
                  onClick={(e) => e.stopPropagation()}
                >
                  <StatusSelect<DemoStatus>
                    value={demo.status}
                    options={DEMO_STATUSES}
                    labels={STATUS_LABELS}
                    onChange={(status) => onStatusChange(id, status)}
                    loading={isUpdating}
                  />
                </td>
                <td className="h-[56px] px-4 align-middle text-right group">
                  <span className="font-sans tabular-nums text-[13px] leading-[18px] text-ink-inactive">
                    {relativeTime(demo.created_at)}
                  </span>
                  <span className="font-sans tabular-nums text-[13px] leading-[18px] text-ink opacity-0 group-hover:opacity-100 ml-1">
                    {absolute}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

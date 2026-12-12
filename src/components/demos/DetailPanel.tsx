"use client";

import { useCallback, useEffect, useRef } from "react";
import { X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DemoLead, DemoStatus } from "@/lib/db/types";
import { statusTone, toneClass } from "@/lib/status-tone";
import { ContactActions } from "@/components/ContactActions";

interface DetailPanelProps {
  demo: DemoLead | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (status: DemoStatus) => void;
  updating: boolean;
  onDelete: () => void;
  focusStatus?: boolean;
  onFocusStatusComplete?: () => void;
}

const STATUS_LABELS: Record<DemoStatus, string> = {
  new: "New",
  contacted: "Contacted",
  demo_scheduled: "Demo scheduled",
  demo_done: "Demo done",
  converted: "Converted",
  lost: "Lost",
};

function StatusSelect({
  value,
  onChange,
  disabled,
}: {
  value: DemoStatus;
  onChange: (status: DemoStatus) => void;
  disabled: boolean;
}) {
  return (
    <Select
      value={value}
      onValueChange={(v) => onChange(v as DemoStatus)}
      disabled={disabled}
    >
      <SelectTrigger
        size="sm"
        className={`tone-pill ${toneClass(statusTone(value))} h-[28px] gap-1.5 rounded-full border-none pl-2.5 pr-2 text-[13px] leading-[18px] font-sans whitespace-nowrap focus-visible:ring-2 focus-visible:ring-accent w-auto min-w-[140px]`}
      >
        <span aria-hidden className="tone-dot size-1.5 shrink-0 rounded-full" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="border border-hairline bg-canvas text-ink p-0.5">
        {Object.entries(STATUS_LABELS).map(([key, label]) => (
          <SelectItem key={key} value={key as DemoStatus} className="text-[13px] leading-[18px]">
            <span aria-hidden className={`tone-dot ${toneClass(statusTone(key))} size-1.5 shrink-0 rounded-full`} />
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const FIELD_LABELS: Record<keyof DemoLead, string> = {
  id: "ID",
  doctor_name: "Doctor",
  clinic_name: "Clinic",
  location_city: "City",
  phone: "Phone",
  consent: "Consent",
  status: "Status",
  created_at: "Received",
  updated_at: "Updated",
};

export function DetailPanel({
  demo,
  open,
  onClose,
  onStatusChange,
  updating,
  onDelete,
  focusStatus,
  onFocusStatusComplete,
}: DetailPanelProps) {
  const handleStatusChange = useCallback(
    (v: unknown) => {
      if (typeof v === "string") {
        onStatusChange(v as DemoStatus);
      }
    },
    [onStatusChange],
  );

  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusStatus && statusRef.current) {
      statusRef.current.focus();
      onFocusStatusComplete?.();
    }
  }, [focusStatus, onFocusStatusComplete]);

  if (!open || !demo) return null;

  return (
    <div
      className="fixed top-0 right-0 h-full w-[420px] bg-canvas text-ink-soft border-l border-hairline shadow-elevation-4 z-50 flex flex-col"
      aria-label="Demo detail"
    >
      {/* Header: close + title */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-canvas shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="p-1 text-ink-inactive hover:text-ink transition-colors rounded-none"
        >
          <X size={18} />
          <span className="sr-only">Close</span>
        </button>
        <h2 className="font-sans text-[32px] leading-[38px] font-[600] tracking-[-1px] text-ink-soft truncate">
          {demo.clinic_name}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <ContactActions phone={demo.phone} name={demo.doctor_name || demo.clinic_name} size="md" />
        <div className="space-y-3">
          {[
            "clinic_name",
            "doctor_name",
            "location_city",
            "phone",
            "consent",
            "status",
            "created_at",
            "updated_at",
          ].map((field) => {
            const value = demo[field as keyof DemoLead];
            let render: React.ReactNode;
            switch (field) {
              case "phone":
                render = (
                  <a href={`tel:${value}`} className="text-ink underline underline-offset-4 hover:text-ink-inactive">
                    {value}
                  </a>
                );
                break;
              case "consent":
                render = <span className="text-ink">{value ? "Yes" : "No"}</span>;
                break;
              case "status":
                render = (
                  <div
                    ref={statusRef}
                    tabIndex={-1}
                    className="outline-none focus:outline-none"
                  >
                    <StatusSelect
                      value={demo.status}
                      onChange={handleStatusChange}
                      disabled={updating}
                    />
                  </div>
                );
                break;
              case "created_at":
              case "updated_at":
                render = (
                  <span className="font-sans tabular-nums text-[13px] leading-[18px] text-ink">
                    {new Date(value as string).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                );
                break;
              default:
                render = (
                  <span className="text-ink">{String(value)}</span>
                );
            }
            return (
              <div key={field} className="space-y-0.5">
                <p className="font-sans tabular-nums text-[11px] leading-[11px] tracking-[-0.2px] text-ink-inactive uppercase">
                  {FIELD_LABELS[field as keyof DemoLead]}
                </p>
                {render}
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-hairline">
          <p className="text-xs font-sans text-ink-muted">
            ID: <span className="font-sans tabular-nums text-ink">{demo.id}</span>
          </p>
        </div>
      </div>

      {/* Footer actions */}
      <div className="border-t border-hairline bg-canvas p-6 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onDelete}
            className="text-sm font-sans text-ink-inactive hover:text-ink underline underline-offset-4 transition-colors px-2 py-2 rounded-md hover:bg-surface-toggle"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

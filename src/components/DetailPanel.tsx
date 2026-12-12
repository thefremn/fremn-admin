"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Pencil } from "lucide-react";
import { CrmButton } from "@/components/ui/crm-button";
import { ContactActions, type ContactInfo } from "@/components/ContactActions";

export interface ActivityItem {
  time: string; // mono timestamp
  title: string;
  copy?: string;
  active?: boolean; // latest event
}

export interface DetailPanelProps {
  open: boolean;
  title: string;
  fields: Array<{ label: string; value: string | number }>;
  activities: ActivityItem[];
  onDismiss: () => void;
  onOpenRecord: () => void;
  /** Label for the open action, e.g. "Edit post". */
  openLabel?: string;
  /** Show the open action as a primary button under the title (e.g. "Edit post"). */
  primaryAction?: boolean;
  /** Shows WhatsApp / Email / Call buttons under the title. */
  contact?: ContactInfo;
  onDelete?: () => void;
  className?: string;
}

export function DetailPanel({
  open,
  title,
  fields,
  activities,
  onDismiss,
  onOpenRecord,
  openLabel = "Open record",
  primaryAction = false,
  contact,
  onDelete,
  className,
}: DetailPanelProps) {
  if (!open) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-start justify-end",
        className,
      )}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-canvas/40 backdrop-blur-sm z-0"
        onClick={onDismiss}
      />
      {/* Panel */}
      <aside
        className={cn(
          "relative z-10 w-[420px] bg-canvas text-ink-soft border-l border-hairline h-full overflow-y-auto shadow-elevation-4",
          className,
        )}
        style={{ padding: "32px 28px" }}
      >
        <h2 className="font-sans text-[32px] font-[600] leading-[38px] tracking-[-1px] text-ink-soft mb-4">
          {title}
        </h2>
        {contact && <ContactActions {...contact} size="md" className="mb-6" />}
        {primaryAction && (
          <CrmButton variant="pill-dark" onClick={onOpenRecord} className="mb-6 gap-2">
            <Pencil size={14} className="shrink-0" />
            {openLabel}
          </CrmButton>
        )}

        {/* Fields */}
        <div className="space-y-6 mb-8">
          {fields.map((field, i) => (
            <div key={i} className="space-y-1">
              <p className="font-sans text-[14px] font-[350] leading-[20px] tracking-[-0.1px] text-ink-muted uppercase tracking-wider">
                {field.label}
              </p>
              <p className="font-sans text-[15px] font-[350] leading-[22px] tracking-[-0.15px] text-ink-soft">
                {field.value}
              </p>
            </div>
          ))}
        </div>

        {/* Activity list */}
        <div className="mb-8 space-y-6">
          {activities.map((activity, i) => (
            <div
              key={i}
              className={cn(
                "relative pl-8 pb-8 font-sans text-[14px] font-[350] leading-[20px] tracking-[-0.1px]",
                "activity-entry",
              )}
            >
              <time
                className="absolute left-0 top-[2px] font-sans tabular-nums text-[13px] font-[400] leading-[18px] tracking-normal text-ink-muted block"
              >
                {activity.time}
              </time>
              <div
                className={cn(
                  "absolute left-0 top-[2px] w-[9px] h-[9px] rounded-full",
                  activity.active ? "activity-dot-active bg-ink" : "activity-dot bg-timeline-rail",
                )}
              />
              <p className="text-ink">{activity.title}</p>
              {activity.copy && (
                <p className="font-sans text-[14px] font-[350] leading-[20px] tracking-[-0.1px] text-ink-muted mt-1 activity-copy">
                  {activity.copy}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-3 pt-6 border-t border-hairline">
          <CrmButton variant="ghost" onClick={onDismiss}>
            Dismiss
          </CrmButton>
          {onDelete && (
            <CrmButton variant="ghost" onClick={onDelete}>
              Delete
            </CrmButton>
          )}
          <CrmButton variant="outline" onClick={onOpenRecord}>
            {openLabel}
          </CrmButton>
        </div>
      </aside>
    </div>
  );
}

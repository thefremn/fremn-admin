"use client";

import { Download, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { DemoStatus } from "@/lib/db/types";
import { statusTone, toneClass } from "@/lib/status-tone";

interface BulkBarProps {
  count: number;
  onClear: () => void;
  onExport: () => void;
  onMarkStatus: (status: DemoStatus) => void;
  onDelete: () => void;
  marking: boolean;
  deleting: boolean;
}

const STATUS_LABELS: Record<DemoStatus, string> = {
  new: "New",
  contacted: "Contacted",
  demo_scheduled: "Demo scheduled",
  demo_done: "Demo done",
  converted: "Converted",
  lost: "Lost",
};

export function BulkBar({
  count,
  onClear,
  onExport,
  onMarkStatus,
  onDelete,
  marking,
  deleting,
}: BulkBarProps) {
  return (
    <div
      className="sticky bottom-0 z-40 bg-canvas border-t border-hairline-bar shadow-elevation-4 h-[72px] px-2 sm:px-6 lg:px-8 flex items-center justify-between shrink-0"
    >
      <div className="font-sans text-[15px] leading-[22px] text-ink">
        {count} selected
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={deleting}
          className="font-sans text-[14px] leading-[18px] text-ink-inactive hover:text-ink h-[40px] rounded-md px-3"
        >
          Clear
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onExport}
          disabled={deleting}
          className="font-sans text-[14px] leading-[18px] text-ink h-[40px] rounded-md px-3 border-ink"
        >
          <Download size={16} className="mr-1" />
          Export CSV
        </Button>
        <div className="flex items-center gap-1">
          <Select
            defaultValue="new"
            onValueChange={(v) => onMarkStatus(v as DemoStatus)}
            disabled={marking || deleting}
          >
            <SelectTrigger
              size="sm"
              className="text-[13px] leading-[18px] font-sans border-none bg-transparent px-1 py-0.5 whitespace-nowrap rounded-full bg-surface-toggle text-ink-inactive focus-visible:ring-0 focus-visible:border-transparent w-[44px]"
            >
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
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDelete}
          disabled={deleting}
          className="font-sans text-[14px] leading-[18px] text-ink-inactive hover:text-ink h-[40px] rounded-md px-3"
        >
          <Trash2 size={16} className="mr-1" />
          Delete {count}
        </Button>
      </div>
    </div>
  );
}

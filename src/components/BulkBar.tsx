"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { CrmButton } from "@/components/ui/crm-button";
import { KeyChip } from "@/components/ui/crm-button";

interface BulkBarProps {
  selectedCount: number;
  onClear: () => void;
  onExportCSV: () => void;
  onMarkHandled: () => void;
  onDelete?: () => void;
  className?: string;
}

export function BulkBar({
  selectedCount,
  onClear,
  onExportCSV,
  onMarkHandled,
  onDelete,
  className,
}: BulkBarProps) {
  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40 h-[72px] bg-canvas border-t border-hairline-bar shadow-elevation-4 flex items-center justify-between px-6",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span className="font-inter text-[15px] font-[350] leading-[22px] tracking-[-0.15px] text-ink">
          {selectedCount} selected
        </span>
      </div>

      <div className="flex items-center gap-2">
        <CrmButton variant="ghost" onClick={onClear}>
          Clear
        </CrmButton>
        <CrmButton variant="outline" onClick={onExportCSV}>
          Export CSV
        </CrmButton>
        <CrmButton variant="outline" onClick={onMarkHandled}>
          Mark handled <KeyChip>E</KeyChip>
        </CrmButton>
        {onDelete && (
          <CrmButton variant="ghost" onClick={onDelete}>
            Delete
          </CrmButton>
        )}
      </div>
    </div>
  );
}

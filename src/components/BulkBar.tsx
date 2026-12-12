"use client";

import * as React from "react";
import { Loader2, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ExportMenu } from "@/components/ExportMenu";
import type { ExportFormat } from "@/lib/export/tables";

interface BulkBarProps {
  selectedCount: number;
  onClear: () => void;
  /** Export just the selected rows. Omit to hide the Export button. */
  onExport?: (format: ExportFormat) => Promise<unknown>;
  /** Ask to delete the selected rows. Omit to hide the Delete button. */
  onDelete?: () => void;
  deleting?: boolean;
  className?: string;
}

/** Sticky bar shown while rows are selected. */
export function BulkBar({ selectedCount, onClear, onExport, onDelete, deleting = false, className }: BulkBarProps) {
  // Esc clears the selection (unless a dialog or menu is handling it).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("[role=dialog],[role=menu],[role=alertdialog]")) onClear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClear]);

  return (
    <div
      role="region"
      aria-label="Selection actions"
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40 flex h-[72px] items-center justify-between gap-4 border-t border-hairline-bar bg-canvas px-6 shadow-elevation-4",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-accent px-2 text-[13px] font-[600] text-accent-foreground tabular-nums">
          {selectedCount}
        </span>
        <span className="text-[15px] text-ink">selected</span>
        <button
          type="button"
          onClick={onClear}
          className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] text-ink-muted transition-colors hover:bg-surface-track hover:text-ink"
        >
          <X size={14} /> Clear
          <kbd className="ml-1 hidden rounded border border-hairline px-1 font-sans text-[11px] sm:inline">Esc</kbd>
        </button>
      </div>

      <div className="flex items-center gap-2">
        {onExport && (
          <ExportMenu
            variant="bar"
            label="Export selected"
            scope={`${selectedCount} selected row${selectedCount === 1 ? "" : "s"}`}
            onExport={onExport}
            disabled={deleting}
          />
        )}
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-red-600 px-3.5 text-[13px] font-[500] text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
            Delete {selectedCount}
          </button>
        )}
      </div>
    </div>
  );
}

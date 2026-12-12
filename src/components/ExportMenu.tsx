"use client";

import * as React from "react";
import { ChevronDown, Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ExportFormat } from "@/lib/export/tables";

/** "Export ▾" → CSV / Excel. `scope` says what will be exported. */
export function ExportMenu({
  onExport,
  scope,
  label = "Export",
  disabled = false,
  variant = "field",
  className,
}: {
  onExport: (format: ExportFormat) => Promise<unknown>;
  scope: string;
  label?: string;
  disabled?: boolean;
  /** field: grey toolbar button; bar: outline button for the bulk bar. */
  variant?: "field" | "bar";
  className?: string;
}) {
  const [busy, setBusy] = React.useState<ExportFormat | null>(null);

  const run = async (format: ExportFormat) => {
    setBusy(format);
    try {
      await onExport(format);
    } finally {
      setBusy(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled || busy !== null}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-[500] transition-colors outline-none disabled:opacity-50",
          "focus-visible:ring-2 focus-visible:ring-accent/50",
          variant === "field"
            ? "border-field-border bg-field text-ink-soft hover:border-field-border-hover"
            : "border-hairline bg-canvas text-ink hover:bg-surface-track",
          className,
        )}
      >
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
        {busy ? "Exporting…" : label}
        <ChevronDown size={14} className="text-ink-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side={variant === "bar" ? "top" : "bottom"} className="w-60 bg-canvas p-1 ring-hairline">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5 text-[12px] font-[400] text-ink-muted">{scope}</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => run("csv")} className="gap-2.5 px-2 py-2 text-[13px]">
            <FileText size={15} />
            <span className="flex-1">CSV</span>
            <span className="text-[12px] opacity-70">.csv</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => run("xlsx")} className="gap-2.5 px-2 py-2 text-[13px]">
            <FileSpreadsheet size={15} />
            <span className="flex-1">Excel</span>
            <span className="text-[12px] opacity-70">.xlsx</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

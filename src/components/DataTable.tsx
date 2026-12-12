"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  width?: string;
  hidden?: (breakpoint: string) => boolean;
  render?: (row: T, index: number) => React.ReactNode;
  isName?: boolean; // column rendered as title style
  isStatus?: boolean; // column rendered as status tag
  isMeta?: boolean; // secondary data in body-sm ink-muted
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  selectedIds: Set<string | number>;
  onRowSelect: (id: string | number, checked: boolean) => void;
  /** Shift+click: set many rows at once. Falls back to calling onRowSelect per row. */
  onRowsSelect?: (ids: (string | number)[], checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  onRowClick?: (row: T) => void;
  selectedRowId: string | number | null;
  /** Pass both to show the table's own search field. Omit when the page renders its own. */
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  emptyState: React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  selectedIds,
  onRowSelect,
  onRowsSelect,
  onSelectAll,
  onRowClick,
  selectedRowId,
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search",
  emptyState,
  className,
}: DataTableProps<T>) {
  // The checkbox column is always there: it's how a selection starts.
  const hasSelection = true;
  const selectedOnPage = data.filter((r) => selectedIds.has(getRowId(r))).length;
  const allSelected = data.length > 0 && selectedOnPage === data.length;
  const someSelected = selectedOnPage > 0 && !allSelected;

  // Shift+click selects every row between the last clicked checkbox and this one.
  const lastIndex = React.useRef<number | null>(null);
  const toggleRow = (index: number, checked: boolean, shift: boolean) => {
    const anchor = lastIndex.current;
    lastIndex.current = index;
    if (shift && anchor !== null && anchor !== index && anchor < data.length) {
      const [a, b] = anchor < index ? [anchor, index] : [index, anchor];
      const ids = data.slice(a, b + 1).map(getRowId);
      if (onRowsSelect) onRowsSelect(ids, checked);
      else ids.forEach((id) => onRowSelect(id, checked));
      return;
    }
    onRowSelect(getRowId(data[index]), checked);
  };

  return (
    <div className={cn("relative w-full", className)}>
      {onSearchChange && (
        <div className="flex items-end gap-4 mb-6">
          <input
            type="search"
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            className="ink-underline w-full max-w-[320px] font-sans text-[15px] font-[350] leading-[22px] tracking-[-0.15px] text-ink placeholder-ink-subtle focus:ring-0 focus:border-ink"
            value={searchQuery ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      )}

      <div className="overflow-x-auto border-b border-hairline">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="text-[12px] font-sans tabular-nums font-[400] leading-[18px] tracking-[1.2px] text-ink-eyebrow uppercase">
              {hasSelection && (
                <th className="h-[56px] w-12 px-4 pb-[10px] text-center">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onCheckedChange={(checked) => onSelectAll(someSelected ? true : checked)}
                    aria-label={allSelected ? "Clear selection on this page" : "Select all on this page"}
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "h-[56px] px-4 pb-[10px] font-sans tabular-nums text-[12px] font-[400] leading-[18px] tracking-[1.2px] text-ink-eyebrow uppercase whitespace-nowrap",
                    col.width ? `w-[${col.width}]` : "",
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (hasSelection ? 1 : 0)}
                  className="h-[56px] px-4 text-center text-ink-muted font-sans text-[22px] font-[350] leading-[30px] tracking-[-0.5px]"
                >
                  {emptyState}
                </td>
              </tr>
            ) : (
              data.map((row, index) => {
                const id = getRowId(row);
                const isSelected = selectedRowId === id;
                const isChecked = selectedIds.has(id);

                return (
                  <tr
                    key={id}
                    aria-selected={isChecked}
                    className={cn(
                      "group cursor-pointer border-b border-hairline hover:bg-surface-track transition-colors",
                      isChecked ? "bg-accent/[0.07]" : "",
                      isSelected ? "surface-track row-open" : "",
                    )}
                    onClick={() => onRowClick?.(row)}
                  >
                    {hasSelection && (
                      <td className="h-[56px] w-12 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={(checked, e) => toggleRow(index, checked, e.shiftKey)}
                          aria-label="Select row"
                        />
                      </td>
                    )}
                    {columns.map((col) => {
                      const isHidden = col.hidden?.("md") === true;
                      const cellContent = col.render ? col.render(row, index) : String((row as Record<string, unknown>)[col.key] ?? "");

                      return (
                        <td
                          key={col.key}
                          className={cn(
                            "h-[56px] px-4 align-middle font-sans text-[15px] font-[350] leading-[22px] tracking-[-0.15px]",
                            col.isName ? "text-ink font-sans text-[16px] font-[350] leading-[22px] tracking-[-0.2px]" : "text-ink-soft",
                            col.isMeta ? "text-ink-muted text-[14px] font-[350] leading-[20px] tracking-[-0.1px]" : "",
                            col.width ? `w-[${col.width}]` : "",
                            isHidden ? "hidden sm:table-cell" : "",
                            "whitespace-nowrap",
                          )}
                        >
                          {cellContent}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function getRowId<T>(row: T): string | number {
  const r = row as Record<string, unknown>;
  return (r["id"] ?? r["_id"] ?? r["key"] ?? Math.random()) as string | number;
}

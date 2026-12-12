"use client";

import * as React from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export function Checkbox({
  checked,
  indeterminate = false,
  onCheckedChange,
  className,
  "aria-label": ariaLabel,
}: {
  checked: boolean;
  /** Some but not all rows selected (header checkbox). */
  indeterminate?: boolean;
  /** The click event is passed so callers can read shiftKey for range selection. */
  onCheckedChange: (checked: boolean, event: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  "aria-label"?: string;
}) {
  const on = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        // A checkbox inside a clickable row must not also open the row.
        e.stopPropagation();
        onCheckedChange(indeterminate ? true : !checked, e);
      }}
      className={cn(
        "relative inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors outline-none",
        "focus-visible:ring-2 focus-visible:ring-accent/50",
        on ? "border-accent bg-accent text-accent-foreground" : "border-field-border-hover bg-field hover:border-ink-muted",
        className,
      )}
    >
      {indeterminate ? <Minus className="size-3" strokeWidth={3} /> : checked ? <Check className="size-3" strokeWidth={3} /> : null}
    </button>
  );
}

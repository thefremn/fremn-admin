"use client";

import * as React from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { humanizeStatus, statusTone, toneClass } from "@/lib/status-tone";

/**
 * Inline status dropdown for table rows: a coloured pill (dot + label +
 * chevron) wrapping a native <select>, so it stays compact and keyboard
 * friendly inside dense tables.
 */
export function StatusSelect<S extends string>({
  value,
  options,
  labels,
  onChange,
  disabled,
  loading,
  className,
  "aria-label": ariaLabel = "Status",
}: {
  value: S;
  options: readonly S[];
  labels?: Partial<Record<S, string>>;
  onChange: (status: S) => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const label = (s: S) => labels?.[s] ?? humanizeStatus(s);

  return (
    <span
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "tone-pill relative inline-flex items-center gap-1.5 h-[26px] rounded-full pl-2.5 pr-2 transition-[filter] hover:brightness-[0.97]",
        "focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-1",
        toneClass(statusTone(value)),
        (disabled || loading) && "opacity-60",
        className,
      )}
    >
      {loading ? (
        <Loader2 aria-hidden className="size-3 shrink-0 animate-spin" />
      ) : (
        <span aria-hidden className="tone-dot size-1.5 shrink-0 rounded-full" />
      )}
      <span className="font-sans text-[13px] font-[400] leading-[18px] whitespace-nowrap">
        {label(value)}
      </span>
      <ChevronDown aria-hidden className="size-3.5 shrink-0 opacity-70" />
      <select
        aria-label={ariaLabel}
        value={value}
        disabled={disabled || loading}
        onChange={(e) => onChange(e.target.value as S)}
        className="absolute inset-0 w-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
      >
        {options.map((s) => (
          <option key={s} value={s}>
            {label(s)}
          </option>
        ))}
      </select>
    </span>
  );
}

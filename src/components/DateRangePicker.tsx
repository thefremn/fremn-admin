"use client";

import * as React from "react";
import { CalendarDays, Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  ALL_TIME,
  DATE_PRESETS,
  type DateRange,
  isAllTime,
  matchPreset,
  parseDay,
  rangeLabel,
  toDay,
} from "@/lib/date-range";

/**
 * "Received" date filter for list tabs: quick presets plus a custom
 * from/to. The chosen range filters the table and the export.
 */
export function DateRangePicker({
  value,
  onChange,
  className,
}: {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [from, setFrom] = React.useState(value.from ?? "");
  const [to, setTo] = React.useState(value.to ?? "");
  const active = !isAllTime(value);
  const preset = matchPreset(value);

  const openChange = (next: boolean) => {
    if (next) {
      // Start the custom fields from the current range each time.
      setFrom(value.from ?? "");
      setTo(value.to ?? "");
    }
    setOpen(next);
  };

  const pick = (range: DateRange) => {
    onChange(range);
    setOpen(false);
  };

  const customError =
    from && !parseDay(from)
      ? "Enter a valid start date."
      : to && !parseDay(to)
        ? "Enter a valid end date."
        : from && to && from > to
          ? "The start date is after the end date."
          : null;
  const customEmpty = !from && !to;

  return (
    <div className={cn("inline-flex items-center", className)}>
      <Popover open={open} onOpenChange={openChange}>
        <PopoverTrigger
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-[500] transition-colors outline-none",
            "focus-visible:ring-2 focus-visible:ring-accent/50",
            active
              ? "border-accent/50 bg-accent/10 text-ink"
              : "border-field-border bg-field text-ink-soft hover:border-field-border-hover",
            active && "rounded-r-none border-r-0",
          )}
          aria-label={`Date range: ${rangeLabel(value)}`}
        >
          <CalendarDays size={15} className={active ? "text-accent" : "text-ink-muted"} />
          <span className="tabular-nums">{rangeLabel(value)}</span>
          <ChevronDown size={14} className="text-ink-muted" />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[min(92vw,460px)] gap-0 overflow-hidden rounded-xl bg-canvas p-0 ring-hairline">
          <div className="flex flex-col sm:flex-row">
            <ul role="listbox" aria-label="Presets" className="flex flex-wrap gap-1 border-b border-hairline p-2 sm:w-[160px] sm:flex-col sm:flex-nowrap sm:border-r sm:border-b-0">
              {DATE_PRESETS.map((p) => {
                const selected = preset?.key === p.key;
                return (
                  <li key={p.key} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => pick(p.range())}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors",
                        selected ? "bg-accent/10 font-[500] text-ink" : "text-ink-soft hover:bg-surface-track",
                      )}
                    >
                      {p.label}
                      {selected && <Check size={14} className="text-accent" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <form
              className="flex flex-1 flex-col gap-3 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!customError && !customEmpty) pick({ from: from || null, to: to || null });
              }}
            >
              <p className="text-[12px] font-[500] tracking-[0.6px] text-ink-eyebrow uppercase">Custom range</p>
              <label className="flex flex-col gap-1 text-[13px] text-ink-muted">
                From
                <input
                  type="date"
                  value={from}
                  max={to || undefined}
                  onChange={(e) => setFrom(e.target.value)}
                  className="field h-9 rounded-lg px-3 text-[14px] text-ink tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-[13px] text-ink-muted">
                To
                <input
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(e) => setTo(e.target.value)}
                  className="field h-9 rounded-lg px-3 text-[14px] text-ink tabular-nums"
                />
              </label>
              <p className="min-h-4 text-[12px] text-red-600 dark:text-red-400" role="alert">
                {customError ?? (customEmpty ? "" : "Both days are included.")}
              </p>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTo(toDay(new Date()))}
                  className="text-[13px] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                >
                  End today
                </button>
                <button
                  type="submit"
                  disabled={!!customError || customEmpty}
                  className="h-8 rounded-lg bg-accent px-3.5 text-[13px] font-[500] text-accent-foreground hover:bg-accent-90 disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
            </form>
          </div>
        </PopoverContent>
      </Popover>
      {active && (
        <button
          type="button"
          onClick={() => onChange(ALL_TIME)}
          aria-label="Clear date range"
          title="Clear date range"
          className="inline-flex h-9 items-center rounded-r-lg border border-l-0 border-accent/50 bg-accent/10 px-2 text-ink-muted transition-colors hover:text-ink"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

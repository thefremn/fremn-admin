"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { humanizeStatus, statusTone, toneClass, type Tone } from "@/lib/status-tone";

/**
 * Coloured status pill with a leading dot. Pass `status` (e.g. "new",
 * "demo_scheduled", "published") to get its tone and label automatically,
 * or `tone` + children to control both.
 */
export function StatusTag({
  status,
  tone,
  children,
  className,
}: {
  status?: string;
  tone?: Tone;
  children?: React.ReactNode;
  className?: string;
}) {
  const resolvedTone = tone ?? statusTone(status);
  return (
    <span
      className={cn(
        "tone-pill inline-flex items-center gap-1.5 rounded-full pl-2 pr-2.5 h-[22px] font-sans text-[13px] font-[400] leading-[18px] tracking-normal whitespace-nowrap",
        toneClass(resolvedTone),
        className,
      )}
    >
      <span aria-hidden className="tone-dot size-1.5 shrink-0 rounded-full" />
      {children ?? (status ? humanizeStatus(status) : null)}
    </span>
  );
}

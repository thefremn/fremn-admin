"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function StatusTag({
  variant = "neutral",
  children,
  className,
}: {
  variant?: "neutral" | "strong";
  children: React.ReactNode;
  className?: string;
}) {
  const base = "rounded-full px-3 py-[2px] h-[22px] font-inter text-[13px] font-[400] leading-[18px] tracking-normal whitespace-nowrap";
  const variants = {
    neutral: "bg-surface-toggle text-ink-inactive",
    strong: "bg-primary text-on-primary",
  };

  return (
    <span className={cn(base, variants[variant], className)}>{children}</span>
  );
}

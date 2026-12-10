"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ children, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-24 font-inter text-[22px] font-[350] leading-[30px] tracking-[-0.5px] text-ink-muted",
        className,
      )}
    >
      {children}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

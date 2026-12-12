"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function CrmButton({
  className,
  variant = "outline",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "pill-dark" | "outline" | "ghost" }) {
  const base = "inline-flex items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50";

  const variants = {
    "pill-dark":
      "bg-accent text-accent-foreground hover:bg-accent-90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded-full px-5 py-0 h-10 font-sans text-[14px] font-[400] leading-[20px] tracking-normal",
    outline:
      "bg-canvas text-ink border border-ink rounded-md px-4 py-0 h-10 font-sans text-[14px] font-[350] leading-[18px] tracking-[-0.1px]",
    ghost:
      "bg-canvas text-ink-subtle rounded-md px-4 py-0 h-10 font-sans text-[14px] font-[350] leading-[18px] tracking-[-0.1px]",
  };

  return (
    <button
      className={cn(base, variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function KeyChip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "bg-canvas text-ink border border-key-border rounded-xs px-1.5 py-[2px] h-[22px] font-sans text-[11px] font-[500] leading-[11px] tracking-[-0.2px] whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

/** Compact "Edit" link for a table row. Doesn't trigger the row's own click. */
export function RowEditButton({ href, label = "Edit", className }: { href: string; label?: string; className?: string }) {
  return (
    <Link
      href={href}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline px-3",
        "font-sans text-[13px] text-ink-soft transition-colors",
        "hover:border-accent hover:bg-accent hover:text-accent-foreground focus-ring-accent",
        className,
      )}
    >
      <Pencil size={13} className="shrink-0" />
      {label}
    </Link>
  );
}

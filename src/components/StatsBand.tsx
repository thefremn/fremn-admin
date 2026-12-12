"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface StatFigure {
  label: string;
  value: number | string;
  note: string;
}

interface StatsBandProps {
  figures: ReadonlyArray<StatFigure>;
  className?: string;
}

export function StatsBand({ figures, className }: StatsBandProps) {
  return (
    <div
      className={cn(
        "bg-primary text-on-primary h-[150px] w-full flex flex-col border-b-2 border-accent",
        className,
      )}
    >
      <div className="flex-1 items-center justify-center px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
        {figures.map((fig, i) => (
          <div key={i} className="text-center">
            <p className="font-sans tabular-nums text-[11px] font-[400] leading-[16px] tracking-[1.2px] text-on-primary-muted mb-1 uppercase">
              {fig.label}
            </p>
            <p className="font-sans text-[40px] font-[600] leading-[48px] tracking-[-2px] text-on-primary mb-1">
              {fig.value}
            </p>
            <p className="font-sans text-[15px] font-[350] leading-[20px] tracking-[-0.2px] text-on-primary">
              {fig.note}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  key: string;
  label: string;
  count: number;
}

interface TabTrackProps {
  tabs: ReadonlyArray<TabItem>;
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export function TabTrack({ tabs, activeKey, onChange, className }: TabTrackProps) {
  return (
    <div
      className={cn(
        "relative flex justify-center pointer-events-none mx-auto",
        className,
      )}
    >
      <div className="pointer-events-auto w-full max-w-[calc(100%-32px)]">
        <div
          className={cn(
            "bg-surface-track rounded-full p-1 h-[42px] flex items-center gap-1 shadow-sm border border-hairline",
          )}
        >
          {tabs.map((tab) => {
            const isActive = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                onClick={() => onChange(tab.key)}
                className={cn(
                  "relative flex items-center gap-2 px-3 py-[7px] min-w-[34px] h-[34px] rounded-full transition-colors shrink-0",
                  isActive
                    ? "bg-primary text-on-primary"
                    : "text-ink-inactive hover:bg-surface-toggle",
                )}
              >
                <span className="font-inter text-[14px] font-[350] leading-[20px] tracking-[-0.1px]">
                  {tab.label}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-[2px] h-[20px] font-dm-mono text-[13px] font-[400] leading-[18px] tracking-normal whitespace-nowrap",
                    isActive
                      ? "bg-button-smoke text-on-primary"
                      : "bg-surface-toggle text-ink-inactive",
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

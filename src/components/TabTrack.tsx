"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  key: string;
  label: string;
  /** Omit to show the tab without a count badge. */
  count?: number | string;
}

interface TabTrackProps {
  tabs: ReadonlyArray<TabItem>;
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export function TabTrack({ tabs, activeKey, onChange, className }: TabTrackProps) {
  // A zero-height sentinel sits just above the sticky track; once it scrolls
  // out of view the track is pinned, and lifts with a shadow (DESIGN.md).
  const sentinelRef = React.useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = React.useState(false);

  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting),
      { rootMargin: "-72px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinelRef} aria-hidden className="h-0" />
      <div
        className={cn(
          "sticky top-[72px] z-30 flex justify-center px-4 mt-6 mb-2 pointer-events-none",
          className,
        )}
      >
        <div
          role="tablist"
          aria-label="Work areas"
          className={cn(
            "pointer-events-auto inline-flex max-w-full items-center gap-1 h-[42px] p-1",
            "rounded-full bg-surface-track border border-hairline",
            "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "transition-shadow duration-200",
            stuck ? "shadow-[0_8px_24px_rgba(0,0,0,0.12)]" : "shadow-none",
          )}
        >
          {tabs.map((tab) => {
            const isActive = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChange(tab.key)}
                className={cn(
                  "flex shrink-0 items-center gap-2 h-[34px] px-4 has-[>span+span]:pr-2 rounded-full transition-colors whitespace-nowrap",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
                  isActive
                    ? "bg-primary text-on-primary"
                    : "text-ink-inactive hover:bg-surface-toggle hover:text-ink-soft",
                )}
              >
                <span className="font-sans text-[14px] font-[350] leading-[20px] tracking-[-0.1px]">
                  {tab.label}
                </span>
                {tab.count !== undefined && (
                <span
                  className={cn(
                    "inline-flex items-center justify-center min-w-[24px] h-[22px] px-2 rounded-full",
                    "font-sans tabular-nums text-[12px] font-[400] leading-none tabular-nums",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "bg-surface-toggle text-ink-inactive",
                  )}
                >
                  {tab.count}
                </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { StatsBand } from "@/components/StatsBand";
import { TabTrack } from "@/components/TabTrack";

export interface CRMShellProps {
  figures: ReadonlyArray<{ label: string; value: number | string; note: string }>;
  tabs: ReadonlyArray<{ key: string; label: string; count: number }>;
  activeTab?: string;
  activeKey?: string;
  onTabChange: (key: string) => void;
  children: React.ReactNode;
  className?: string;
}

export function CRMShell({
  figures,
  tabs,
  activeTab,
  activeKey,
  onTabChange,
  children,
  className,
}: CRMShellProps) {
  const active = activeKey ?? activeTab ?? "";
  return (
    <div className={cn("min-h-screen bg-canvas text-ink-soft", className)}>
      {/* Stats band - full width, 300px */}
      <StatsBand figures={figures} />

      {/* Tab track - sticky, 42px, pinned 16px from top */}
      <TabTrack tabs={tabs} activeKey={active} onChange={onTabChange} />

      {/* Workspace - 48px side margins at desktop, sections on 72px white space */}
      <main className="relative z-10 pt-2 px-6 lg:px-12 min-h-full">
        <div className="max-w-[1600px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

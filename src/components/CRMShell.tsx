"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { TabTrack, type TabItem } from "@/components/TabTrack";

export interface CRMShellProps {
  tabs: ReadonlyArray<TabItem>;
  activeTab?: string;
  activeKey?: string;
  onTabChange: (key: string) => void;
  children: React.ReactNode;
  className?: string;
}

/** Tab track + workspace. The app header is rendered once by the dashboard layout. */
export function CRMShell({
  tabs,
  activeTab,
  activeKey,
  onTabChange,
  children,
  className,
}: CRMShellProps) {
  const active = activeKey ?? activeTab ?? "";
  return (
    <div className={cn("text-ink-soft", className)}>
      <TabTrack tabs={tabs} activeKey={active} onChange={onTabChange} />
      <main className="pt-2 pb-16 px-6 lg:px-12">
        <div className="max-w-[1600px] mx-auto">{children}</div>
      </main>
    </div>
  );
}

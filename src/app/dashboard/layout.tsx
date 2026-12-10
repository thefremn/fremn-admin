"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CRMShell } from "@/components/CRMShell";
import { useAuth } from "@/context/AuthContext";

// Single config object for placeholder stats — easy to wire to real data later.
const STATS_CONFIG = {
  "form-submissions": { label: "Form submissions", value: 124, note: "3 since yesterday" },
  "demos-created": { label: "Demos created", value: 18, note: "2 this week" },
  "solvia-requests": { label: "Solvia requests", value: 42, note: "5 awaiting reply" },
  "blog-posts": { label: "Blog posts", value: 26, note: "4 scheduled" },
} as const;

const TABS = [
  { key: "form-submissions", label: "Form submissions", count: 124 },
  { key: "demos-created", label: "Demos created", count: 18 },
  { key: "solvia-requests", label: "Solvia requests", count: 42 },
  { key: "blog-posts", label: "Blog posts", count: 26 },
] as const;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { loading, session } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const tab = new URL(window.location.href).searchParams.get("tab");
      if (tab && TABS.some((t) => t.key === tab)) return tab;
    }
    return "form-submissions";
  });

  useEffect(() => {
    if (!loading && !session) {
      router.push("/login");
    }
  }, [loading, session, router]);

  const figures = Object.values(STATS_CONFIG);

  if (loading || !session) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="animate-pulse rounded-full w-8 h-8 bg-ink" />
      </div>
    );
  }

  return (
    <CRMShell
      figures={figures}
      tabs={TABS}
      activeTab={activeTab}
      onTabChange={(key) => {
        setActiveTab(key);
        const url = new URL(window.location.href);
        url.searchParams.set("tab", key);
        window.history.replaceState({}, "", url.toString());
      }}
    >
      {children}
    </CRMShell>
  );
}

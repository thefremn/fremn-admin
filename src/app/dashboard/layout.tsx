"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { CRMShell } from "@/components/CRMShell";
import { useAuth } from "@/context/AuthContext";
import type { DashboardStats } from "@/lib/db/stats";
import { parseDashboardTab } from "@/lib/dashboard-tabs";

const PENDING = "—";

function buildTabs(stats: DashboardStats | null) {
  return [
    { key: "overview", label: "Overview" },
    { key: "form-submissions", label: "Form submissions", count: stats?.requests.total ?? PENDING },
    { key: "demos-created", label: "Demos created", count: stats?.demos.total ?? PENDING },
    { key: "solvia-requests", label: "Solvia requests", count: stats?.solvia.total ?? PENDING },
    { key: "blog-posts", label: "Blog posts", count: stats?.blog.total ?? PENDING },
  ];
}

async function fetchStats(): Promise<DashboardStats> {
  const res = await fetch("/api/stats", { cache: "no-store" });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error ?? "Failed to load stats");
  return body as DashboardStats;
}

function DashboardTabs({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = parseDashboardTab(searchParams.get("tab"));
  const [stats, setStats] = useState<DashboardStats | null>(null);

  // Refresh tab counts on tab change and when the window regains focus,
  // so they follow edits and deletes made in the work areas.
  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      fetchStats()
        .then((next) => {
          if (!cancelled) setStats(next);
        })
        .catch((err) => {
          toast.error(err instanceof Error ? err.message : "Failed to load stats");
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", refresh);
    };
  }, [activeTab]);

  return (
    <CRMShell
      tabs={buildTabs(stats)}
      activeTab={activeTab}
      onTabChange={(key) => router.replace(`/dashboard?tab=${key}`, { scroll: false })}
    >
      {children}
    </CRMShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { loading, session } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !session) {
      router.push("/login");
    }
  }, [loading, session, router]);

  if (loading || !session) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="animate-pulse rounded-full w-8 h-8 bg-ink" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      {pathname === "/dashboard" ? (
        <Suspense fallback={null}>
          <DashboardTabs>{children}</DashboardTabs>
        </Suspense>
      ) : pathname === "/dashboard/blog" || pathname === "/dashboard/demos" ? (
        // These list pages render their own CRMShell (filter tabs + workspace).
        children
      ) : (
        <main className="px-6 lg:px-12 py-8">
          <div className="max-w-[1600px] mx-auto">{children}</div>
        </main>
      )}
    </div>
  );
}

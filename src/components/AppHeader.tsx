"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

export function AppHeader() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const onHome = pathname === "/dashboard";

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 bg-header text-on-header border-b-2 border-accent">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-6 lg:px-12">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/dashboard"
            className="font-sans text-[20px] font-[600] leading-none tracking-[-0.4px] focus-ring-accent rounded-sm"
          >
            FREMN
          </Link>
          <span className="hidden sm:inline font-sans tabular-nums text-[11px] uppercase tracking-[1.2px] text-on-header-muted">
            Admin
          </span>
          {!onHome && (
            <Link
              href="/dashboard"
              className="ml-2 inline-flex items-center gap-1.5 rounded-full px-3 h-8 font-sans text-[13px] text-on-header-muted hover:text-on-header hover:bg-header-hover transition-colors focus-ring-accent"
            >
              <ArrowLeft size={14} className="shrink-0" />
              Dashboard
            </Link>
          )}
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <ThemeSwitcher />
          {user?.email && (
            <span className="hidden md:inline truncate font-sans text-[13px] text-on-header-muted">
              {user.email}
            </span>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full px-3 h-8 font-sans text-[13px] text-on-header-muted hover:text-on-header hover:bg-header-hover transition-colors focus-ring-accent"
          >
            <LogOut size={14} className="shrink-0" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}

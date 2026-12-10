"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const navItems = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/blog", label: "Blog Posts" },
  { href: "/dashboard/careers", label: "Careers" },
  { href: "/dashboard/leads", label: "Pilot Requests" },
  { href: "/dashboard/solvia", label: "Solvia Requests" },
  { href: "/dashboard/testimonials", label: "Testimonials" },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`
        fixed left-0 top-0 h-full w-[220px] z-40
        bg-canvas border-r border-hairline
        flex flex-col
        transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        md:translate-x-0
      `}
    >
      <div className="px-6 py-6 flex items-center justify-between">
        <div>
          <span className="font-newsreader text-[16px] font-[600] leading-[22px] tracking-[-0.2px] text-ink-soft">
            FREMN
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
              isActive(href)
                ? "bg-surface-track text-ink"
                : "text-ink-inactive hover:text-ink hover:bg-surface-toggle border border-transparent"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-3 pb-6">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-ink-subtle hover:text-ink rounded-md"
          onClick={handleSignOut}
        >
          <LogOut size={16} className="shrink-0" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}

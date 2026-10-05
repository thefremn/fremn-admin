"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  Inbox,
  MessagesSquare,
  Quote,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/blog", label: "Blog Posts", icon: FileText },
  { href: "/dashboard/careers", label: "Careers", icon: Briefcase },
  { href: "/dashboard/leads", label: "Pilot Requests", icon: Inbox },
  { href: "/dashboard/solvia", label: "Solvia Requests", icon: MessagesSquare },
  { href: "/dashboard/testimonials", label: "Testimonials", icon: Quote },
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
        bg-[rgba(11,14,23,0.97)] border-r border-[rgba(255,255,255,0.05)]
        flex flex-col backdrop-blur-xl
        transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        md:translate-x-0
      `}
    >
      <div className="px-6 py-6 flex items-center justify-between">
        <div>
          <span className="font-display text-xl font-bold bg-gradient-to-r from-blue to-cyan bg-clip-text text-transparent">
            FREMN
          </span>
          <p className="text-xs text-muted-text mt-0.5">CMS</p>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
              isActive(href)
                ? "bg-[rgba(30,107,255,0.1)] border border-[rgba(30,107,255,0.2)] text-primary-text"
                : "text-muted-text hover:text-primary-text hover:bg-[rgba(255,255,255,0.03)] border border-transparent"
            }`}
          >
            <Icon size={16} className="shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-3 pb-6">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-text hover:text-primary-text rounded-xl"
          onClick={handleSignOut}
        >
          <LogOut size={16} className="shrink-0" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}

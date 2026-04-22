"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

interface TopBarProps {
  title: string;
  onMenuToggle: () => void;
}

export default function TopBar({ title, onMenuToggle }: TopBarProps) {
  const { user } = useAuth();

  return (
    <header className="h-14 flex items-center justify-between px-4 sm:px-8 border-b border-[rgba(255,255,255,0.05)] bg-[rgba(11,14,23,0.8)] backdrop-blur-sm shrink-0">
      <div className="flex items-center gap-3">
        {/* Hamburger — mobile only */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuToggle}
          className="md:hidden h-8 w-8 text-muted-text hover:text-primary-text"
        >
          <Menu size={18} />
        </Button>
        <h1 className="font-display text-base sm:text-lg font-semibold text-primary-text">{title}</h1>
      </div>
      <span className="text-xs sm:text-sm text-muted-text truncate max-w-[140px] sm:max-w-none">
        {user?.email}
      </span>
    </header>
  );
}

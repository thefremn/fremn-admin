"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

interface TopBarProps {
  title: string;
  onMenuToggle: () => void;
}

export default function TopBar({ title, onMenuToggle }: TopBarProps) {
  const { user } = useAuth();

  return (
    <header className="h-14 flex items-center justify-between px-4 sm:px-8 border-b border-hairline bg-canvas shrink-0">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuToggle}
          className="md:hidden h-8 w-8 text-ink-inactive hover:text-ink"
        >
          <span className="text-[14px]">☰</span>
        </Button>
        <h1 className="font-inter text-[16px] font-[350] leading-[22px] tracking-[-0.2px] text-ink-soft">
          {title}
        </h1>
      </div>
      <span className="text-xs sm:text-sm text-ink-muted truncate max-w-[140px] sm:max-w-none">
        {user?.email}
      </span>
    </header>
  );
}

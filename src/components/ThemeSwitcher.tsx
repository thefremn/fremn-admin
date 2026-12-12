"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
] as const;

// True only after hydration, so the server and first client render match.
const subscribe = () => () => {};
const useMounted = () => React.useSyncExternalStore(subscribe, () => true, () => false);

/** Light / Dark / System segmented switch, styled for the dark app header. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const current = mounted ? (theme ?? "dark") : null;

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn("inline-flex items-center gap-0.5 rounded-full bg-header-hover p-0.5", className)}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const selected = current === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-full transition-colors focus-ring-accent",
              selected
                ? "bg-on-header text-header"
                : "text-on-header-muted hover:text-on-header",
            )}
          >
            <Icon size={14} className="shrink-0" />
          </button>
        );
      })}
    </div>
  );
}

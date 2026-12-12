"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

/** Переключатель темы. До монтирования резервирует место без скачка layout. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <span aria-hidden="true" className={cn("inline-block h-11 w-11", className)} />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Включить светлую тему" : "Включить тёмную тему"}
      title={isDark ? "Светлая тема" : "Тёмная тема"}
      aria-pressed={isDark}
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-full border border-transparent text-muted transition-colors duration-150 hover:border-border hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      {isDark ? <Sun className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" /> : <Moon className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" />}
    </button>
  );
}

"use client";

import { useId } from "react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  ariaLabel?: string;
  side?: "top" | "bottom";
  className?: string;
  contentClassName?: string;
}

/**
 * Простой доступный тултип на CSS: показывается по hover и по фокусу.
 * Триггер получает aria-describedby с полным текстом подсказки.
 */
export function Tooltip({
  content,
  children,
  ariaLabel,
  side = "top",
  className,
  contentClassName,
}: TooltipProps) {
  const id = useId();

  return (
    <span
      tabIndex={0}
      aria-label={ariaLabel}
      aria-describedby={id}
      className={cn(
        "group relative inline-flex cursor-help items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      {children}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "pointer-events-none absolute left-1/2 z-50 w-60 max-w-[calc(100vw-3rem)] -translate-x-1/2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-normal leading-relaxed text-foreground opacity-0 shadow-lift transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
          contentClassName,
        )}
      >
        {content}
      </span>
    </span>
  );
}

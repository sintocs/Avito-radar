import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";
import { toneBar, type Tone } from "./tone";

type ProgressSize = "sm" | "md";

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  tone?: Tone;
  size?: ProgressSize;
  /** Обязательная текстовая метка для скринридеров. */
  ariaLabel: string;
}

const sizeClasses: Record<ProgressSize, string> = {
  sm: "h-1.5",
  md: "h-2.5",
};

/** Линейный индикатор 0–100 с корректной ролью progressbar. */
export function ProgressBar({
  value,
  tone = "accent",
  size = "sm",
  ariaLabel,
  className,
  ...props
}: ProgressBarProps) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safeValue)}
      className={cn("w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-border/60", sizeClasses[size], className)}
      {...props}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-out", toneBar[tone])}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

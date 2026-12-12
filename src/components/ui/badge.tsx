import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";
import { toneBadge, type Tone } from "./tone";

export type BadgeTone = Tone;
type BadgeSize = "sm" | "md";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  dot?: boolean;
  icon?: ReactNode;
}

const sizeClasses: Record<BadgeSize, string> = {
  sm: "gap-1.5 px-2.5 py-0.5 text-[0.7rem]",
  md: "gap-1.5 px-3 py-1 text-xs",
};

/** Компактный статус-бейдж: тон, точка-сигнал или иконка, опционально. */
export function Badge({
  className,
  tone = "neutral",
  size = "md",
  dot = false,
  icon,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium leading-5",
        sizeClasses[size],
        toneBadge[tone],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full bg-current", tone !== "neutral" && "animate-pulse-soft")}
        />
      ) : null}
      {icon ? (
        <span aria-hidden="true" className="shrink-0 [&>svg]:h-3.5 [&>svg]:w-3.5">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}

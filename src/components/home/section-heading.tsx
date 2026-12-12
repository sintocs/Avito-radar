import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  id?: string;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  titleClassName?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  action,
  className,
  titleClassName,
}: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-col gap-6 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-2xl">
        <p className="eyebrow flex items-center gap-2.5">
          <span aria-hidden="true" className="h-px w-6 bg-accent/70" />
          {eyebrow}
        </p>
        <h2
          id={id}
          className={cn(
            "mt-3.5 font-display text-[1.9rem] font-bold leading-[1.12] tracking-[-0.035em] sm:text-[2.3rem] lg:text-[2.65rem]",
            titleClassName,
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted sm:text-base">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0 md:pb-1">{action}</div> : null}
    </div>
  );
}

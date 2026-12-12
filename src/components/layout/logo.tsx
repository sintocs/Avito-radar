import Link from "next/link";

import { cn } from "@/lib/utils";

export function RadarMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("h-8 w-8", className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="9.5" className="fill-foreground" />
      <circle cx="9.5" cy="22.5" r="2.1" className="fill-signal" />
      <path
        d="M9.5 18.3a4.2 4.2 0 0 1 4.2 4.2"
        fill="none"
        strokeWidth="1.9"
        strokeLinecap="round"
        className="stroke-background"
      />
      <path
        d="M9.5 14.1a8.4 8.4 0 0 1 8.4 8.4"
        fill="none"
        strokeWidth="1.9"
        strokeLinecap="round"
        className="stroke-background/75"
      />
      <path
        d="M9.5 9.9a12.6 12.6 0 0 1 12.6 12.6"
        fill="none"
        strokeWidth="1.9"
        strokeLinecap="round"
        className="stroke-background/45"
      />
    </svg>
  );
}

export interface LogoProps {
  className?: string;
  href?: string;
  withWordmark?: boolean;
}

export function Logo({ className, href = "/", withWordmark = true }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
      aria-label="Авито Радар — на главную"
    >
      <RadarMark />
      {withWordmark ? (
        <span className="font-display text-[1.02rem] font-bold leading-none tracking-[-0.03em]">
          Авито <span className="font-semibold text-accent-strong">Радар</span>
        </span>
      ) : null}
    </Link>
  );
}

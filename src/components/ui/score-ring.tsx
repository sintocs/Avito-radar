import { cn } from "@/lib/utils";
import { scoreTone, toneStroke, type Tone } from "./tone";

type ScoreRingSize = "sm" | "md" | "lg" | "xl";

const sizeMap: Record<ScoreRingSize, { box: string; number: string; caption: string }> = {
  sm: { box: "h-[4.25rem] w-[4.25rem]", number: "text-xl", caption: "text-[0.5rem]" },
  md: { box: "h-[5.5rem] w-[5.5rem]", number: "text-2xl", caption: "text-[0.55rem]" },
  lg: { box: "h-[7rem] w-[7rem]", number: "text-[2rem]", caption: "text-[0.6rem]" },
  xl: { box: "h-[8.5rem] w-[8.5rem]", number: "text-[2.6rem]", caption: "text-[0.65rem]" },
};

export interface ScoreRingProps {
  score: number;
  size?: ScoreRingSize;
  tone?: Tone;
  label?: string;
  className?: string;
}

/**
 * Кольцевой индикатор общего балла.
 * Число всегда продублировано текстом, кольцо декоративно.
 */
export function ScoreRing({ score, size = "lg", tone, label, className }: ScoreRingProps) {
  const safeScore = Math.max(0, Math.min(100, score));
  const resolvedTone = tone ?? scoreTone(safeScore);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - safeScore / 100);

  return (
    <div
      role="img"
      aria-label={`Балл ${Math.round(safeScore)} из 100${label ? `, ${label}` : ""}`}
      className={cn("relative inline-flex shrink-0 items-center justify-center", sizeMap[size].box, className)}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="7" className="stroke-border/80" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("transition-[stroke-dashoffset] duration-700 ease-out", toneStroke[resolvedTone])}
        />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className={cn(
            "font-display font-bold tabular-nums tracking-tight text-tabular text-foreground",
            sizeMap[size].number,
          )}
        >
          {Math.round(safeScore)}
        </span>
        <span className={cn("mt-1 font-medium uppercase tracking-[0.14em] text-muted", sizeMap[size].caption)}>
          из 100
        </span>
      </span>
    </div>
  );
}

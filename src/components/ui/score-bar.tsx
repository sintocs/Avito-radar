import { cn, percent } from "@/lib/utils";
import { scoreTone, toneBar, type Tone } from "./tone";

const SEGMENTS = 10;

export interface ScoreBarProps {
  label: string;
  score: number;
  /** Вес фактора в итоговом балле, в процентах. */
  weightPct?: number;
  tone?: Tone;
  className?: string;
  compact?: boolean;
  showValue?: boolean;
}

/**
 * Сегментированная шкала оценки 0–100.
 * Сегменты — визуальное представление, значение дублируется текстом и aria.
 */
export function ScoreBar({
  label,
  score,
  weightPct,
  tone,
  className,
  compact = false,
  showValue = true,
}: ScoreBarProps) {
  const safeScore = Math.max(0, Math.min(100, score));
  const resolvedTone = tone ?? scoreTone(safeScore);
  const filled = Math.round(safeScore / (100 / SEGMENTS));

  return (
    <div className={cn("w-full", className)}>
      <div className={cn("flex items-baseline justify-between gap-3", compact ? "mb-1.5" : "mb-2")}>
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className={cn("truncate font-medium text-foreground", compact ? "text-xs" : "text-[0.82rem]")}>
            {label}
          </span>
          {weightPct !== undefined ? (
            <span className="shrink-0 text-[0.68rem] tabular-nums text-muted">{percent(weightPct)}</span>
          ) : null}
        </span>
        {showValue ? (
          <span className={cn("shrink-0 font-display font-semibold tabular-nums text-tabular", compact ? "text-xs" : "text-sm")}>
            {Math.round(safeScore)}
          </span>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label={`${label}: ${Math.round(safeScore)} из 100`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(safeScore)}
        className="flex items-center gap-[3px]"
      >
        {Array.from({ length: SEGMENTS }).map((_, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-300",
              index < filled ? toneBar[resolvedTone] : "bg-border/80",
              index === SEGMENTS - 1 && filled === 0 && "bg-border/80",
            )}
          />
        ))}
      </div>
    </div>
  );
}

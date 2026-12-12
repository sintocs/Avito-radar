import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

export interface RatingStarsProps {
  rating: number;
  className?: string;
  starClassName?: string;
  /** Показывать число рядом со звёздами. */
  showValue?: boolean;
}

/** Пять звёзд с числовым дублированием для скринридеров. */
export function RatingStars({ rating, className, starClassName, showValue = false }: RatingStarsProps) {
  const rounded = Math.round(rating);

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span
        role="img"
        aria-label={`Оценка ${rating.toFixed(1).replace(".", ",")} из 5`}
        className="inline-flex items-center gap-0.5"
      >
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5",
              index <= rounded ? "fill-warning text-warning" : "fill-transparent text-border",
              starClassName,
            )}
          />
        ))}
      </span>
      {showValue ? (
        <span className="text-xs font-semibold tabular-nums text-foreground">{rating.toFixed(1).replace(".", ",")}</span>
      ) : null}
    </span>
  );
}

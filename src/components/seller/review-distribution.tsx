import type { ReviewDistribution } from "@/lib/types";
import { cn, formatNumber, percent } from "@/lib/utils";

export interface ReviewDistributionBarProps {
  distribution: ReviewDistribution;
  percentages: ReviewDistribution;
  className?: string;
  showCounts?: boolean;
}

/** Трёхцветная полоса распределения отзывов с текстовым дублированием. */
export function ReviewDistributionBar({
  distribution,
  percentages,
  className,
  showCounts = true,
}: ReviewDistributionBarProps) {
  const total = distribution.positive + distribution.neutral + distribution.negative;
  const items = [
    { key: "positive", label: "Положительные", count: distribution.positive, share: percentages.positive, color: "bg-success" },
    { key: "neutral", label: "Нейтральные", count: distribution.neutral, share: percentages.neutral, color: "bg-warning" },
    { key: "negative", label: "Отрицательные", count: distribution.negative, share: percentages.negative, color: "bg-danger" },
  ];

  return (
    <div className={className}>
      <div
        role="img"
        aria-label={`Распределение отзывов: положительные ${percentages.positive}%, нейтральные ${percentages.neutral}%, отрицательные ${percentages.negative}%`}
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-muted ring-1 ring-inset ring-border/60"
      >
        {total > 0
          ? items.map((item) => (
              <span
                key={item.key}
                aria-hidden="true"
                className={cn("h-full", item.color)}
                style={{ width: `${item.share}%` }}
              />
            ))
          : null}
      </div>
      {showCounts ? (
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {items.map((item) => (
            <div key={item.key}>
              <dt className="flex items-center gap-1.5 text-[0.65rem] text-muted">
                <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", item.color)} />
                {item.label}
              </dt>
              <dd className="mt-0.5 text-[0.78rem] font-semibold tabular-nums">
                {formatNumber(item.count)}
                <span className="ml-1 text-[0.65rem] font-normal text-muted">{percent(item.share)}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

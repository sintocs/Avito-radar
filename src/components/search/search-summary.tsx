import { Radar } from "lucide-react";

import type { SearchResult } from "@/lib/types";
import { formatNumber, formatPrice, percent } from "@/lib/utils";

export interface SearchSummaryProps {
  result: SearchResult;
}

/** Сводка выдачи: 4 ключевых показателя и время анализа. */
export function SearchSummary({ result }: SearchSummaryProps) {
  const { summary, total, page, perPage, items, tookMs } = result;
  const start = total === 0 ? 0 : (page - 1) * perPage + 1;
  const end = items.length === 0 ? 0 : start + items.length - 1;

  const metrics = [
    {
      label: "Найдено",
      value: formatNumber(total),
      note: total === 0 ? "ничего не подошло" : "по текущим условиям",
    },
    {
      label: "Медианная цена",
      value: summary.medianPrice > 0 ? formatPrice(summary.medianPrice) : "—",
      note: "по выборке",
    },
    {
      label: "Низкий риск отзывов",
      value: total > 0 ? percent(summary.lowRiskShare) : "—",
      note: "продавцов без сигналов",
    },
    {
      label: "Средний балл",
      value: total > 0 ? String(summary.averageScore) : "—",
      note: "из 100",
    },
  ];

  return (
    <div className="rounded-2xl border border-border bg-surface/70 p-4">
      <dl className="grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-4 md:gap-x-0">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className={
              index === 0
                ? "md:pr-5"
                : "md:border-l md:border-border md:pl-5 md:pr-5 md:last:pr-0"
            }
          >
            <dt className="text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-muted">{metric.label}</dt>
            <dd className="mt-1">
              <span className="block font-display text-[1.15rem] font-bold leading-none tracking-tight tabular-nums text-tabular sm:text-[1.3rem]">
                {metric.value}
              </span>
              <span className="mt-1.5 block text-[0.65rem] text-muted">{metric.note}</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/80 pt-3 text-[0.65rem] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Radar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Анализ занял {Math.max(1, tookMs)} мс
        </span>
        {total > 0 ? (
          <span>
            Показаны {formatNumber(start)}–{formatNumber(end)} из {formatNumber(total)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

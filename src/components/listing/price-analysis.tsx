import { Info, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { Listing, PriceAnalysis } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export interface PriceAnalysisSectionProps {
  listing: Listing;
  price: PriceAnalysis;
}

export function PriceAnalysisSection({ listing, price }: PriceAnalysisSectionProps) {
  const unknown = price.level === "unknown" || price.benchmark <= 0;
  const tooCheap = price.level === "below" && price.deltaPercent <= -35;
  const max = Math.max(listing.price, price.benchmark, 1) * 1.08;
  const listingWidth = Math.min(100, (listing.price / max) * 100);
  const benchmarkWidth = Math.min(100, (price.benchmark / max) * 100);

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold tracking-tight">Цена и рынок</h2>
        {!unknown ? (
          <Badge
            tone={
              tooCheap
                ? "danger"
                : price.level === "below"
                  ? "success"
                  : price.level === "above"
                    ? "warning"
                    : "neutral"
            }
            size="sm"
          >
            {price.level === "below"
              ? `−${Math.abs(Math.round(price.deltaPercent))}% к медиане`
              : price.level === "above"
                ? `+${Math.round(price.deltaPercent)}% к медиане`
                : "В пределах медианы"}
          </Badge>
        ) : null}
      </div>

      {unknown ? (
        <div className="mt-4 flex gap-2.5 rounded-2xl border border-border bg-surface-muted/50 p-4 text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-foreground">Сравнить с рынком не получилось</p>
            <p className="mt-1 text-xs leading-relaxed">{price.explanation}</p>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm leading-relaxed text-muted">{price.explanation}</p>

          <div className="mt-4 space-y-3">
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
                <span className="font-medium text-foreground">Цена объявления</span>
                <span className="font-semibold tabular-nums">{formatPrice(listing.price)}</span>
              </div>
              <ProgressBar value={listingWidth} tone="accent" ariaLabel={`Цена объявления ${formatPrice(listing.price)}`} />
            </div>
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
                <span className="font-medium text-muted">Медиана рынка</span>
                <span className="font-semibold tabular-nums text-muted">{formatPrice(price.benchmark)}</span>
              </div>
              <ProgressBar value={benchmarkWidth} tone="neutral" ariaLabel={`Медиана рынка ${formatPrice(price.benchmark)}`} />
            </div>
          </div>

          <p className="mt-3 text-[0.68rem] leading-relaxed text-muted">
            Ориентир рассчитан {price.sampleSize > 0 ? `по ${price.sampleSize} похожим предложениям` : "по доступным данным"}.
            Медиана — ориентир для сравнения, а не оценка конкретного экземпляра.
          </p>

          {tooCheap ? (
            <div className="mt-3 flex gap-2 rounded-xl border border-danger/25 bg-danger-soft/50 p-3 text-danger">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="text-[0.74rem] leading-relaxed">
                Цена значительно ниже рынка. Это не приговор, но повод проверить продавца и
                договориться о личном осмотре.
              </p>
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}

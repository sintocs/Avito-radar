import { Minus, TrendingDown, TrendingUp } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { SellerAnalysis, TrustFactor } from "@/lib/types";
import { cn } from "@/lib/utils";

function impactText(factor: TrustFactor): string {
  if (factor.impact > 0) return `+${factor.impact}`;
  return String(factor.impact);
}

export interface TrustFactorsProps {
  analysis: SellerAnalysis;
  className?: string;
}

/** Факторы, из которых собран индекс доверия продавца. */
export function TrustFactors({ analysis, className }: TrustFactorsProps) {
  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">Факторы доверия</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">Что поднимает и что снижает индекс.</p>
        </div>
        <p className="font-display text-2xl font-bold tabular-nums tracking-tight">
          {analysis.trustScore}
          <span className="ml-1 text-xs font-medium text-muted">/ 100</span>
        </p>
      </div>

      <ul className="mt-4 divide-y divide-border/70">
        {analysis.factors.map((factor) => {
          const Icon =
            factor.direction === "positive" ? TrendingUp : factor.direction === "negative" ? TrendingDown : Minus;
          return (
            <li key={factor.code} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                  factor.direction === "positive"
                    ? "border-success/20 bg-success-soft/60 text-success"
                    : factor.direction === "negative"
                      ? "border-danger/20 bg-danger-soft/60 text-danger"
                      : "border-border bg-surface-muted/60 text-muted",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[0.82rem] font-medium">{factor.label}</p>
                  <span
                    className={cn(
                      "shrink-0 text-[0.72rem] font-semibold tabular-nums",
                      factor.impact < 0
                        ? "text-danger"
                        : factor.direction === "positive" && factor.impact > 0
                          ? "text-success"
                          : "text-muted",
                    )}
                  >
                    {impactText(factor)} п.
                  </span>
                </div>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">{factor.description}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 border-t border-border/70 pt-3 text-[0.65rem] leading-relaxed text-muted">
        Индекс доверия — ориентир для проверки, а не гарантия безопасной сделки.
      </p>
    </Card>
  );
}

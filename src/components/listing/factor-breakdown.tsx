import { Check, Minus } from "lucide-react";

import { Card } from "@/components/ui/card";
import { ScoreBar } from "@/components/ui/score-bar";
import type { ScoreBreakdownItem } from "@/lib/types";
import { percent } from "@/lib/utils";

export interface FactorBreakdownProps {
  breakdown: ScoreBreakdownItem[];
  overallScore: number;
}

function contribution(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

export function FactorBreakdown({ breakdown, overallScore }: FactorBreakdownProps) {
  const totalWeight = breakdown.reduce((sum, item) => sum + item.weightPct, 0);

  return (
    <Card id="breakdown" className="scroll-mt-24 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">Из чего складывается балл</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Шесть факторов с прозрачным весом. Итог — сумма вкладов, а не «чёрный ящик».
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface-muted/50 px-3 py-2 text-right">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-muted">Σ весов {percent(totalWeight)}</p>
          <p className="font-display text-lg font-bold leading-tight tabular-nums">{overallScore} / 100</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {breakdown.map((factor) => (
          <div key={factor.key} className="rounded-2xl border border-border bg-surface-muted/30 p-4">
            <ScoreBar label={factor.label} score={factor.score} weightPct={factor.weightPct} />
            <p className="mt-2.5 text-[0.72rem] leading-relaxed text-muted">{factor.explanation}</p>

            {factor.positives.length > 0 || factor.negatives.length > 0 ? (
              <ul className="mt-2.5 space-y-1">
                {factor.positives.slice(0, 2).map((text) => (
                  <li key={text} className="flex items-start gap-1.5 text-[0.7rem] leading-snug text-foreground/75">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />
                    {text}
                  </li>
                ))}
                {factor.negatives.slice(0, 2).map((text) => (
                  <li key={text} className="flex items-start gap-1.5 text-[0.7rem] leading-snug text-foreground/75">
                    <Minus className="mt-0.5 h-3 w-3 shrink-0 text-warning" strokeWidth={3} aria-hidden="true" />
                    {text}
                  </li>
                ))}
              </ul>
            ) : null}

            <p className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-[0.64rem] text-muted">
              <span>Вклад в итог</span>
              <span className="font-semibold tabular-nums text-foreground">
                {contribution(factor.weightedScore)} из {factor.weightPct}
              </span>
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}

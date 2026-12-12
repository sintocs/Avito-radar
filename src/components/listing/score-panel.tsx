import { Info } from "lucide-react";

import { Card } from "@/components/ui/card";
import { ScoreBadge } from "@/components/ui/level-badge";
import { ScoreRing } from "@/components/ui/score-ring";
import type { ListingAnalysis, ScoreLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

const meaningByLevel: Record<ScoreLevel, string> = {
  excellent: "Ключевые сигналы в порядке — всё равно проверьте товар при встрече.",
  good: "В целом надёжный вариант, но уточните детали перед сделкой.",
  fair: "Есть вопросы, которые стоит проверить: цену, описание или продавца.",
  risky: "Много тревожных сигналов. Будьте особенно осторожны.",
};

export interface ScorePanelProps {
  analysis: ListingAnalysis;
  className?: string;
}

/** Ключевой балл объявления и его короткая расшифровка. */
export function ScorePanel({ analysis, className }: ScorePanelProps) {
  return (
    <Card className={cn("p-5", className)}>
      <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-muted">Итоговый балл</p>
      <div className="mt-3 flex items-center gap-4">
        <ScoreRing score={analysis.overallScore} size="lg" label={analysis.label} />
        <div className="min-w-0">
          <ScoreBadge level={analysis.level} size="sm" />
          <p className="mt-2 text-[0.78rem] leading-relaxed text-muted">{analysis.summary}</p>
        </div>
      </div>

      {analysis.explanation.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {analysis.explanation.slice(0, 2).map((text) => (
            <li
              key={text}
              className="rounded-full border border-border bg-surface-muted/60 px-2.5 py-1 text-[0.66rem] leading-snug text-muted"
            >
              {text}
            </li>
          ))}
        </ul>
      ) : null}

      <p className="mt-3 text-[0.72rem] leading-relaxed text-muted">
        <span className="font-semibold text-foreground">Что это значит: </span>
        {meaningByLevel[analysis.level]}
      </p>

      <p className="mt-3 flex items-start gap-1.5 border-t border-border/80 pt-3 text-[0.64rem] leading-relaxed text-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Оценка автоматическая и не гарантирует безопасность сделки.
      </p>
    </Card>
  );
}

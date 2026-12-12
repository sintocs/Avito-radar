import { CheckCircle2, ShieldAlert, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/ui/level-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { ReviewFraudAnalysis } from "@/lib/types";
import { cn, formatNumber, percent } from "@/lib/utils";

export interface FraudPanelProps {
  fraud: ReviewFraudAnalysis;
  className?: string;
}

const severityShort: Record<string, string> = {
  high: "высокая",
  medium: "средняя",
  low: "низкая",
  info: "инфо",
};

/** Подробный, но вероятностный анализ риска накрутки отзывов. */
export function FraudPanel({ fraud, className }: FraudPanelProps) {
  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-muted">Анализ отзывов</p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight">Риск накрутки</h2>
        </div>
        <RiskBadge kind="fraud" level={fraud.level} />
      </div>

      <div className="mt-4 rounded-2xl border border-border bg-surface-muted/45 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-muted">Индекс риска</p>
            <p className="mt-1 font-display text-[2rem] font-bold leading-none tracking-tight tabular-nums">
              {fraud.riskScore}
              <span className="ml-1 text-sm font-medium text-muted">/ 100</span>
            </p>
          </div>
          <p className="max-w-xs text-[0.72rem] leading-relaxed text-muted">{fraud.label}</p>
        </div>
        <ProgressBar
          value={fraud.riskScore}
          tone={fraud.level === "high" ? "danger" : fraud.level === "medium" ? "warning" : "success"}
          ariaLabel={`Риск накрутки отзывов: ${fraud.riskScore} из 100`}
          className="mt-3"
        />
        <div className="mt-1.5 flex justify-between text-[0.62rem] text-muted">
          <span>0 · нет сигналов</span>
          <span>100 · высокий риск</span>
        </div>
      </div>

      <div className="mt-4 flex gap-2.5 rounded-2xl border border-warning/30 bg-warning-soft/50 p-4">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <p className="text-[0.76rem] leading-relaxed text-foreground/80">
          <strong className="font-semibold text-foreground">Это оценка, а не обвинение.</strong>{" "}
          {fraud.disclaimer}
        </p>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">Обнаруженные сигналы</h3>
          {fraud.factors.length > 0 ? (
            <ul className="mt-2.5 space-y-2.5">
              {fraud.factors.map((factor) => (
                <li key={factor.code} className="rounded-xl border border-border bg-surface-muted/30 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <ShieldAlert
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          factor.severity === "high"
                            ? "text-danger"
                            : factor.severity === "medium"
                              ? "text-warning"
                              : "text-muted",
                        )}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-[0.78rem] font-medium leading-snug">{factor.label}</p>
                        <p className="mt-0.5 text-[0.7rem] leading-relaxed text-muted">{factor.description}</p>
                        {factor.evidence ? (
                          <p className="mt-1 text-[0.7rem] leading-relaxed text-muted">{factor.evidence}</p>
                        ) : null}
                      </div>
                    </div>
                    <span className="flex shrink-0 flex-col items-end gap-0.5 text-[0.68rem] font-semibold tabular-nums text-warning">
                      +{factor.impact}
                      <span className="text-[0.62rem] font-medium uppercase tracking-[0.06em] text-muted">
                        {severityShort[factor.severity] ?? factor.severity}
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 flex items-center gap-2 rounded-xl border border-success/25 bg-success-soft/40 p-3 text-[0.76rem] text-success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Выраженных сигналов накрутки не найдено.
            </p>
          )}
        </div>

        <div>
          <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">Что выглядит нормально</h3>
          {fraud.positiveSignals.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5">
              {fraud.positiveSignals.map((signal) => (
                <li key={signal} className="flex items-start gap-2 text-[0.74rem] leading-relaxed text-foreground/80">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                  {signal}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-[0.74rem] text-muted">Позитивных сигналов для уверенного вывода пока мало.</p>
          )}

          <h3 className="mt-5 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">Статистика выборки</h3>
          <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.72rem]">
            {[
              ["Отзывов", formatNumber(fraud.stats.total)],
              ["За 30 дней", formatNumber(fraud.stats.reviewsLast30Days)],
              ["Макс. всплеск", `${fraud.stats.longestBurst7Days} / 7 дн.`],
              ["Групп повторов", formatNumber(fraud.stats.duplicateGroups)],
              ["Шаблонных", percent(fraud.stats.templateSharePercent)],
              ["Противоречий", formatNumber(fraud.stats.contradictions)],
              ["Без активности", formatNumber(fraud.stats.zeroActivityAuthors)],
              ["Средняя по выборке", fraud.stats.averageRating.toFixed(1).replace(".", ",")],
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-2 border-b border-border/60 py-1">
                <dt className="text-muted">{label}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3 text-[0.65rem] text-muted">
        <span>Методика {fraud.methodVersion}</span>
        <Badge tone="neutral" size="sm">
          не обвинение
        </Badge>
      </div>
    </Card>
  );
}

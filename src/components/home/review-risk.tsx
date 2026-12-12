import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowLeftRight,
  CheckCircle2,
  Copy,
  TriangleAlert,
  UserX,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/ui/level-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { FRAUD_LEVEL_META, REVIEW_METHOD_VERSION } from "@/lib/constants";
import { fraudRiskRange } from "@/components/ui/fraud-thresholds";
import { cn } from "@/lib/utils";

import { SectionHeading } from "./section-heading";

const signals: Array<{ icon: LucideIcon; title: string; description: string }> = [
  {
    icon: Activity,
    title: "Всплески активности",
    description: "Резкий рост отзывов за короткий период без соразмерного роста сделок.",
  },
  {
    icon: Copy,
    title: "Шаблонные тексты",
    description: "Похожие формулировки, повторяющиеся группы и отзывы под копирку.",
  },
  {
    icon: UserX,
    title: "Слабые аккаунты",
    description: "Авторы без истории, зарегистрированные пачками в один период.",
  },
  {
    icon: ArrowLeftRight,
    title: "Противоречия",
    description: "Оценка не совпадает с текстом, а рейтинг меняется неестественно резко.",
  },
];

const demoFactors = [
  {
    icon: CheckCircle2,
    tone: "success" as const,
    title: "Ровная динамика отзывов",
    description: "36 месяцев без аномальных всплесков активности.",
  },
  {
    icon: CheckCircle2,
    tone: "success" as const,
    title: "Подтверждённые сделки",
    description: "68% отзывов связаны с закрытыми сделками.",
  },
  {
    icon: TriangleAlert,
    tone: "warning" as const,
    title: "Умеренный всплеск",
    description: "14 отзывов за 7 дней — в пределах нормы для активного продавца.",
  },
  {
    icon: Copy,
    tone: "warning" as const,
    title: "2 группы похожих текстов",
    description: "Совпадающие формулировки у 3 авторов — слабый сигнал.",
  },
];

// Числовые диапазоны берём из общего UI-модуля, синхронизированного с review-fraud.ts.
const levels = [
  {
    range: fraudRiskRange("low"),
    label: FRAUD_LEVEL_META.low.short,
    description: "Признаков накрутки нет или они единичны.",
    className: "border-success/30 bg-success-soft/60",
    dot: "bg-success",
    text: "text-success",
  },
  {
    range: fraudRiskRange("medium"),
    label: FRAUD_LEVEL_META.medium.short,
    description: "Есть аномалии — читайте расшифровку факторов.",
    className: "border-warning/30 bg-warning-soft/60",
    dot: "bg-warning",
    text: "text-warning",
  },
  {
    range: fraudRiskRange("high"),
    label: FRAUD_LEVEL_META.high.short,
    description: "Много согласованных сигналов. Проверяйте особенно внимательно.",
    className: "border-danger/30 bg-danger-soft/60",
    dot: "bg-danger",
    text: "text-danger",
  },
];

export function ReviewRisk() {
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24">
      <div className="container-page py-16 sm:py-24">
        <SectionHeading
          id="reviews-title"
          eyebrow="Риск накрутки"
          title="Показываем вероятность, а не выносим приговор"
          description="Алгоритм ищет статистические сигналы в отзывах и профиле продавца. Результат — оценка риска с расшифровкой, а не обвинение и не «чёрный список»."
          action={
            <Badge tone="neutral" size="sm">
              Методика {REVIEW_METHOD_VERSION}
            </Badge>
          }
        />

        <div className="mt-10 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          <div>
            <ul className="space-y-5">
              {signals.map((signal) => {
                const Icon = signal.icon;
                return (
                  <li key={signal.title} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted shadow-sm"
                    >
                      <Icon className="h-[1.1rem] w-[1.1rem]" strokeWidth={1.8} />
                    </span>
                    <div>
                      <h3 className="font-display text-[0.95rem] font-semibold tracking-tight">{signal.title}</h3>
                      <p className="mt-1 text-[0.83rem] leading-relaxed text-muted">{signal.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-7 flex gap-3 rounded-2xl border border-warning/30 bg-warning-soft/60 p-4">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              <p className="text-[0.78rem] leading-relaxed text-foreground/85">
                <strong className="font-semibold text-foreground">Это вероятность, а не доказательство.</strong>{" "}
                Высокий риск не означает, что продавец нарушает правила. Решение о сделке всегда остаётся
                за вами.
              </p>
            </div>
          </div>

          <div>
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-[0.95rem] font-semibold tracking-tight">Профиль отзывов продавца</h3>
                <Badge tone="neutral" size="sm">
                  Пример
                </Badge>
              </div>

              <div className="mt-4 rounded-2xl border border-success/25 bg-success-soft/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-success">Индекс риска</p>
                    <p className="mt-1 font-display text-[2rem] font-bold leading-none tracking-tight tabular-nums text-tabular">
                      18
                      <span className="ml-1 text-sm font-medium text-muted">/ 100</span>
                    </p>
                  </div>
                  <RiskBadge level="low" size="sm" />
                </div>
                <ProgressBar
                  value={18}
                  tone="success"
                  ariaLabel="Риск накрутки отзывов: 18 из 100"
                  className="mt-3"
                />
                <div className="mt-1.5 flex items-center justify-between text-[0.62rem] text-muted">
                  <span>0 · чисто</span>
                  <span>100 · высокий риск</span>
                </div>
              </div>

              <p className="mt-5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Что повлияло</p>
              <ul className="mt-3 space-y-3">
                {demoFactors.map((factor) => {
                  const Icon = factor.icon;
                  return (
                    <li key={factor.title} className="flex gap-3">
                      <Icon
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          factor.tone === "success" ? "text-success" : "text-warning",
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-[0.8rem] font-medium leading-snug">{factor.title}</p>
                        <p className="mt-0.5 text-[0.72rem] leading-relaxed text-muted">{factor.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3 text-[0.65rem] text-muted">
                <span>Вероятностная оценка · не обвинение</span>
                <span className="font-mono text-[0.62rem]">review-heuristics · 1.0</span>
              </div>
            </Card>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {levels.map((level) => (
                <div key={level.label} className={cn("rounded-2xl border p-3", level.className)}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("flex items-center gap-1.5 text-[0.72rem] font-semibold", level.text)}>
                      <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", level.dot)} />
                      {level.label}
                    </span>
                    <span className="text-[0.62rem] tabular-nums text-muted">{level.range}</span>
                  </div>
                  <p className="mt-1.5 text-[0.68rem] leading-snug text-foreground/80">{level.description}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[0.65rem] leading-relaxed text-muted">
              Уровни — ориентир для проверки. Сервис не утверждает, что продавец накручивает отзывы.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

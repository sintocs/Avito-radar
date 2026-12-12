import type { CSSProperties } from "react";
import { Info, Radar, ShieldCheck, Sparkles, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RiskBadge, ScoreBadge } from "@/components/ui/level-badge";
import { ScoreBar } from "@/components/ui/score-bar";
import { ScoreRing } from "@/components/ui/score-ring";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import { Tooltip } from "@/components/ui/tooltip";
import { TRUST_WEIGHTS } from "@/lib/constants";
import type { ScoreBreakdownItem, ScoreComponentKey } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

const DEMO_SCORES: Array<{ key: ScoreComponentKey; label: string; score: number; note: string }> = [
  { key: "relevance", label: "Соответствие", score: 96, note: "Модель, память и город совпадают с запросом" },
  { key: "price", label: "Цена", score: 92, note: "На 12% ниже медианы по 34 похожим предложениям" },
  { key: "seller", label: "Продавец", score: 93, note: "6 лет на Avito, 214 отзывов, 4,9 рейтинга" },
  { key: "description", label: "Описание", score: 84, note: "Есть характеристики, но не указан ресурс батареи" },
  { key: "freshness", label: "Свежесть", score: 90, note: "Опубликовано сегодня, 1 240 просмотров" },
  { key: "photos", label: "Фото", score: 88, note: "7 фото, товар на снимках соответствует описанию" },
];

const DEMO_BREAKDOWN: ScoreBreakdownItem[] = DEMO_SCORES.map((item) => {
  const weightPct = TRUST_WEIGHTS[item.key];
  return {
    key: item.key,
    label: item.label,
    weightPct,
    score: item.score,
    weightedScore: (item.score * weightPct) / 100,
    explanation: item.note,
    positives: [],
    negatives: [],
  };
});

const DEMO_OVERALL = Math.round(DEMO_BREAKDOWN.reduce((sum, item) => sum + item.weightedScore, 0));

/**
 * Статический демо-разбор объявления для первого экрана.
 * Данные не приходят из API — это витрина формата объяснимой оценки.
 */
export function AnalysisPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[33rem]">
      <div
        aria-hidden="true"
        className="absolute -inset-8 -z-10 rounded-[3rem] bg-accent/[0.05] blur-2xl"
      />
      <div
        aria-hidden="true"
        style={{ "--radar-x": "68%", "--radar-y": "18%" } as CSSProperties}
        className="absolute -right-28 -top-28 -z-10 hidden h-[28rem] w-[28rem] rounded-full bg-radar opacity-70 sm:block"
      />

      <Card className="relative overflow-hidden rounded-[1.75rem] bg-surface/95 shadow-lift backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3 border-b border-border/80 bg-surface-muted/50 px-5 py-3">
          <span className="inline-flex items-center gap-2 text-[0.72rem] font-semibold text-foreground">
            <Radar className="h-4 w-4 text-accent" aria-hidden="true" />
            Разбор объявления
            <span className="hidden font-normal text-muted sm:inline">· 6 факторов</span>
          </span>
          <Badge tone="neutral" size="sm" icon={<Sparkles />}>
            Пример
          </Badge>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-start gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/demo/iphone-13.svg"
              alt="iPhone 13, демонстрационное изображение"
              width={72}
              height={72}
              className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl border border-border object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-muted">
                Смартфоны · Москва
              </p>
              <h3 className="mt-0.5 truncate font-display text-[1.02rem] font-semibold tracking-tight">
                iPhone 13, 128 ГБ
              </h3>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <p className="font-display text-xl font-bold tabular-nums tracking-tight text-tabular">
                  {formatPrice(42_000)}
                </p>
                <p className="text-[0.7rem] text-muted">медиана {formatPrice(47_800)}</p>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone="neutral" size="sm">
                  Хорошее состояние
                </Badge>
                <Badge tone="neutral" size="sm" className="hidden sm:inline-flex">
                  Самовывоз
                </Badge>
                <Badge tone="success" size="sm">
                  −12% к медиане
                </Badge>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 items-start gap-3 rounded-2xl border border-border bg-surface-muted/40 p-3.5 min-[470px]:grid-cols-[auto_1fr] min-[470px]:items-center min-[470px]:gap-4 sm:p-4">
            <ScoreRing score={DEMO_OVERALL} size="lg" label="Отличный вариант" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <ScoreBadge level="excellent" size="sm" />
                <RiskBadge level="low" short size="sm" />
              </div>
              <p className="mt-2 text-[0.78rem] leading-relaxed text-muted">
                Цена ниже рынка, продавец с длинной историей. Фото и описание не противоречат друг другу
                — серьёзных сигналов риска не найдено.
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-border px-3.5 py-2.5">
            <SellerAvatar name="Марина К." size="md" verified />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.82rem] font-semibold">Марина К.</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.7rem] text-muted">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3 fill-warning text-warning" aria-hidden="true" />
                  4,9
                </span>
                <span aria-hidden="true">·</span>
                <span>214 отзывов</span>
                <span aria-hidden="true">·</span>
                <span>6 лет на Avito</span>
              </p>
            </div>
            <RiskBadge level="low" short size="sm" className="hidden shrink-0 min-[400px]:inline-flex" />
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="flex items-center gap-1.5 text-[0.78rem] font-semibold">
                Почему такой балл
                <Tooltip
                  ariaLabel="Как считается итоговый балл"
                  content="Итог — сумма оценок шести факторов с учётом их весов. Каждый вклад можно проверить."
                  contentClassName="w-64"
                >
                  <Info className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                </Tooltip>
              </h4>
              <span className="text-[0.66rem] font-medium uppercase tracking-[0.12em] text-muted">
                Σ оценка × вес
              </span>
            </div>
            <div className="mt-2.5 grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
              {DEMO_BREAKDOWN.map((item) => (
                <ScoreBar
                  key={item.key}
                  label={item.label}
                  score={item.score}
                  weightPct={item.weightPct}
                  compact
                />
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3 text-[0.66rem] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              Проверены цена, продавец и отзывы
            </span>
            <span className="tabular-nums">radar-score · v1.0</span>
          </div>
        </div>
      </Card>

      <div className="absolute -bottom-5 -right-3 hidden items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 shadow-lift xl:flex">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-signal" />
        <span className="text-[0.7rem] font-medium">Риск отзывов: 18 / 100</span>
      </div>
    </div>
  );
}

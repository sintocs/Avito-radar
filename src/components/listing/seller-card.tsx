import Link from "next/link";
import { ArrowUpRight, CalendarDays, Info, Package, ShieldCheck, Timer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/ui/level-badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { RatingStars } from "@/components/ui/rating-stars";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import { ReviewDistributionBar } from "@/components/seller/review-distribution";
import type { Seller, SellerAnalysis, TrustFactor } from "@/lib/types";
import { cn, formatAge, formatNumber, reviewsLabel } from "@/lib/utils";

function responseLabel(minutes?: number): string {
  if (!minutes) return "нет данных";
  if (minutes >= 60) return `≈ ${Math.round(minutes / 60)} ч`;
  return `≈ ${minutes} мин`;
}

function factorImpact(factor: TrustFactor) {
  if (factor.impact > 0) return `+${factor.impact}`;
  return String(factor.impact);
}

export interface SellerCardProps {
  seller: Seller;
  analysis: SellerAnalysis;
  /** Показывать ли бейдж демо-источника. */
  demo?: boolean;
  className?: string;
}

/** Карточка продавца на странице объявления. */
export function SellerCard({ seller, analysis, demo = false, className }: SellerCardProps) {
  const trustTone = analysis.level === "high" ? "success" : analysis.level === "medium" ? "warning" : "danger";
  const keyFactors = [...analysis.factors]
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .slice(0, 3);

  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <SellerAvatar name={seller.name} size="lg" verified={seller.isVerified} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[0.63rem] font-bold uppercase tracking-[0.16em] text-muted">Продавец</p>
              {demo ? (
                <Badge tone="neutral" size="sm">
                  Демо
                </Badge>
              ) : null}
              {seller.isBusiness ? (
                <Badge tone="accent" size="sm">
                  Бизнес
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 font-display text-[1.1rem] font-semibold tracking-tight">
              <Link
                href={`/seller/${seller.id}`}
                className="rounded-sm transition-colors hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {seller.name}
              </Link>
            </p>
            <p className="mt-0.5 text-[0.72rem] text-muted">
              {seller.city}
              {seller.isBusiness ? " · бизнес-аккаунт" : ""}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] text-muted">
              <RatingStars rating={seller.rating} />
              <span className="font-medium text-foreground">{seller.rating.toFixed(1).replace(".", ",")}</span>
              <span className="text-[0.64rem] text-muted">на платформе</span>
              <span aria-hidden="true">·</span>
              <span>{reviewsLabel(seller.reviewsCount)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="space-y-3">
          <div className="rounded-2xl border border-border bg-surface-muted/45 p-3.5">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-[0.63rem] font-semibold uppercase tracking-[0.12em] text-muted">Индекс доверия</p>
                <p className="mt-0.5 font-display text-[1.7rem] font-bold leading-none tracking-tight tabular-nums">
                  {analysis.trustScore}
                  <span className="ml-1 text-xs font-medium text-muted">/ 100</span>
                </p>
              </div>
              <RiskBadge kind="trust" level={analysis.level} short size="sm" />
            </div>
            <ProgressBar
              value={analysis.trustScore}
              tone={trustTone}
              ariaLabel={`Индекс доверия продавца: ${analysis.trustScore} из 100`}
              className="mt-2.5"
            />
            <ReviewDistributionBar
              distribution={analysis.reviewDistribution}
              percentages={analysis.reviewPercentages}
              className="mt-3"
            />
            <p className="mt-1.5 text-[0.64rem] leading-relaxed text-muted">
              {seller.reviewBreakdown
                ? `Все отзывы профиля · ${formatNumber(seller.reviewsCount)}`
                : `По доступной выборке · ${formatNumber(analysis.reviewDistribution.positive + analysis.reviewDistribution.neutral + analysis.reviewDistribution.negative)}`}
            </p>
          </div>

          <ul className="grid grid-cols-2 gap-2 text-[0.7rem]">
            <li className="flex items-start gap-1.5">
              <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-muted">На Avito</p>
                <p className="font-medium text-foreground">{formatAge(analysis.joinedDaysAgo)}</p>
              </div>
            </li>
            <li className="flex items-start gap-1.5">
              <Package className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-muted">Активных</p>
                <p className="font-medium text-foreground">{formatNumber(seller.activeListings)}</p>
              </div>
            </li>
            <li className="flex items-start gap-1.5">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-muted">Сделок</p>
                <p className="font-medium text-foreground">{formatNumber(seller.closedDeals)}</p>
              </div>
            </li>
            <li className="flex items-start gap-1.5">
              <Timer className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-muted">Ответ</p>
                <p className="font-medium text-foreground">{responseLabel(seller.responseTimeMinutes)}</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          {keyFactors.length > 0 ? (
            <div className="rounded-2xl border border-border bg-surface-muted/30 p-3.5">
              <p className="text-[0.63rem] font-semibold uppercase tracking-[0.12em] text-muted">Ключевые факторы</p>
              <ul className="mt-2 space-y-1.5">
                {keyFactors.map((factor) => (
                  <li key={factor.code} className="flex items-start justify-between gap-2 text-[0.72rem] leading-snug">
                    <span className="text-muted">{factor.label}</span>
                    <span
                      className={cn(
                        "shrink-0 font-semibold tabular-nums",
                        factor.impact < 0
                          ? "text-danger"
                          : factor.direction === "positive" && factor.impact > 0
                            ? "text-success"
                            : "text-muted",
                      )}
                    >
                      {factorImpact(factor)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-2xl border border-border bg-surface-muted/30 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <RiskBadge kind="fraud" level={analysis.fraud.level} short size="sm" />
              <span className="text-[0.68rem] font-medium tabular-nums text-muted">
                риск {analysis.fraud.riskScore} / 100
              </span>
            </div>
            <p className="mt-1.5 flex items-start gap-1 text-[0.64rem] leading-relaxed text-muted">
              <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              Вероятностная оценка, не обвинение.
            </p>
          </div>
        </div>
      </div>

      <Link
        href={`/seller/${seller.id}`}
        className={buttonClasses({ variant: "secondary", size: "sm", fullWidth: true, className: "mt-3" })}
      >
        Профиль продавца
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </Card>
  );
}

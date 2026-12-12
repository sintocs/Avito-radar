import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  MapPin,
  MessagesSquare,
  Package,
  ShieldCheck,
  Timer,
} from "lucide-react";

import { ListingCard } from "@/components/listing/listing-card";
import { FraudPanel } from "@/components/seller/fraud-panel";
import { RatingHistoryChart } from "@/components/seller/rating-history-chart";
import { ReviewCard } from "@/components/seller/review-card";
import { ReviewDistributionBar } from "@/components/seller/review-distribution";
import { TrustFactors } from "@/components/seller/trust-factors";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { RiskBadge } from "@/components/ui/level-badge";
import { RatingStars } from "@/components/ui/rating-stars";
import { ScoreRing } from "@/components/ui/score-ring";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import { DISCLAIMER_SHORT } from "@/lib/constants";
import { formatAge, formatDate, formatNumber, reviewsLabel } from "@/lib/utils";
import { getSellerProfile } from "@/server/services/catalog";

export const dynamic = "force-dynamic";

const getProfile = cache((id: string) => getSellerProfile(id));

interface SellerPageProps {
  params: Promise<{ id: string }>;
}

function responseLabel(minutes?: number): string {
  if (!minutes) return "Нет данных";
  if (minutes >= 60) return `≈ ${Math.round(minutes / 60)} ч`;
  return `≈ ${minutes} мин`;
}

export async function generateMetadata({ params }: SellerPageProps): Promise<Metadata> {
  const { id } = await params;
  const profile = await getProfile(id);
  if (!profile) return { title: "Продавец не найден" };

  return {
    title: `${profile.seller.name} — профиль продавца`,
    description: `Индекс доверия ${profile.analysis.trustScore} из 100, ${profile.seller.reviewsCount} отзывов и вероятностная оценка риска накрутки.`,
  };
}

export default async function SellerPage({ params }: SellerPageProps) {
  const { id } = await params;
  const profile = await getProfile(id);
  if (!profile) notFound();

  const { seller, analysis, reviews, listings } = profile;
  const trustTone = analysis.level === "high" ? "success" : analysis.level === "medium" ? "warning" : "danger";
  const fullDistribution = Boolean(seller.reviewBreakdown);

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-mesh opacity-65" />
      <div className="container-page relative py-6 sm:py-8">
        <Link
          href="/search"
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Назад к поиску
        </Link>

        <Card className="mt-4 p-5 shadow-lift sm:p-7">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral" size="sm">
                  {profile.demo ? "Демо-профиль" : "Профиль продавца"}
                </Badge>
                {seller.isVerified ? (
                  <Badge tone="success" size="sm" icon={<BadgeCheck />}>
                    Телефон подтверждён
                  </Badge>
                ) : null}
                {seller.isBusiness ? (
                  <Badge tone="accent" size="sm" icon={<Building2 />}>
                    Бизнес-аккаунт
                  </Badge>
                ) : null}
              </div>

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <SellerAvatar name={seller.name} size="xl" verified={seller.isVerified} />
                <div className="min-w-0">
                  <h1 className="break-words font-display text-[1.9rem] font-bold leading-[1.1] tracking-[-0.04em] sm:text-[2.4rem]">
                    {seller.name}
                  </h1>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {seller.city}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      На Avito с {formatDate(seller.joinedAt)}
                    </span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-[0.64rem] font-semibold uppercase tracking-[0.08em] text-muted">
                      Рейтинг платформы
                    </span>
                    <RatingStars rating={seller.rating} showValue />
                    <span className="text-xs text-muted">{reviewsLabel(seller.reviewsCount)}</span>
                    <span className="text-xs text-muted">·</span>
                    <span className="text-xs text-muted">{formatAge(analysis.joinedDaysAgo)} на площадке</span>
                  </div>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Активные", value: formatNumber(seller.activeListings), icon: Package },
                  { label: "Закрытые сделки", value: formatNumber(seller.closedDeals), icon: ShieldCheck },
                  { label: "Ответ", value: responseLabel(seller.responseTimeMinutes), icon: Timer },
                  { label: "Отзывов в выборке", value: formatNumber(reviews.length), icon: MessagesSquare },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="rounded-xl border border-border bg-surface-muted/40 px-3 py-2.5">
                      <dt className="flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.08em] text-muted">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.label}
                      </dt>
                      <dd className="mt-1 font-display text-[1.05rem] font-semibold leading-none tabular-nums">{item.value}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            <div className="rounded-2xl border border-border bg-surface-muted/45 p-4">
              <div className="flex items-center gap-3">
                <ScoreRing score={analysis.trustScore} size="lg" tone={trustTone} label={analysis.label} />
                <div className="min-w-0">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-muted">Индекс доверия</p>
                  <div className="mt-1.5">
                    <RiskBadge kind="trust" level={analysis.level} />
                  </div>
                </div>
              </div>
              <p className="mt-3 text-[0.78rem] leading-relaxed text-muted">{analysis.summary}</p>
            </div>
          </div>
        </Card>

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
          <TrustFactors analysis={analysis} />
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight">Отзывы и оценки</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Средняя рассчитана по доступной выборке — {reviewsLabel(reviews.length)}. Полная
                  история на платформе может отличаться.
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-[2rem] font-bold leading-none tracking-tight tabular-nums">
                  {analysis.averageReviewRating.toFixed(1).replace(".", ",")}
                  <span className="ml-1 text-xs font-medium text-muted">/ 5</span>
                </p>
                <p className="mt-0.5 text-[0.62rem] text-muted">средняя по выборке</p>
                <RatingStars rating={analysis.averageReviewRating} className="mt-1" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">
                {fullDistribution
                  ? `Все отзывы продавца (${formatNumber(seller.reviewsCount)})`
                  : `По доступной выборке (${formatNumber(reviews.length)})`}
              </h3>
              <span className="text-[0.62rem] text-muted">
                {fullDistribution ? "по профилю" : "по выборке"}
              </span>
            </div>
            <ReviewDistributionBar
              distribution={analysis.reviewDistribution}
              percentages={analysis.reviewPercentages}
              className="mt-2"
            />
            <p className="mt-4 border-t border-border/70 pt-3 text-[0.68rem] leading-relaxed text-muted">
              {fullDistribution
                ? `Средняя рассчитана по выборке ${reviews.length} из ${seller.reviewsCount} отзывов. Распределение выше — по всем отзывам профиля.`
                : "Средняя и распределение рассчитаны по доступной выборке; полная история на платформе может отличаться."}
            </p>
          </Card>
        </div>

        <div className="mt-5">
          <RatingHistoryChart history={seller.ratingHistory} sellerName={seller.name} />
        </div>

        <div className="mt-5">
          <FraudPanel fraud={analysis.fraud} />
        </div>

        <div className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Репутация</p>
              <h2 className="mt-2 font-display text-[1.6rem] font-bold tracking-[-0.03em]">Отзывы покупателей</h2>
              <p className="mt-1 text-sm text-muted">
                {reviewsLabel(reviews.length)} в доступной выборке. Тексты не редактируются.
              </p>
            </div>
            <Badge tone="neutral" size="sm">
              {reviews.length} показано
            </Badge>
          </div>

          {reviews.length > 0 ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState icon={<MessagesSquare />} title="Отзывов пока нет" description="У продавца ещё нет отзывов в доступной выборке — оценивать репутацию рано." />
            </div>
          )}
        </div>

        <div className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Объявления</p>
              <h2 className="mt-2 font-display text-[1.6rem] font-bold tracking-[-0.03em]">Что продаёт продавец</h2>
              <p className="mt-1 text-sm text-muted">Активные объявления с оценкой и проверкой продавца.</p>
            </div>
            <Badge tone="neutral" size="sm">
              {listings.length} показано
            </Badge>
          </div>

          {listings.length > 0 ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {listings.map((item) => (
                <ListingCard key={item.listing.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState icon={<Package />} title="Нет активных объявлений" description="У продавца пока нет объявлений в каталоге." />
            </div>
          )}
        </div>

        <p className="mt-8 border-t border-border pt-5 text-[0.7rem] leading-relaxed text-muted">
          {DISCLAIMER_SHORT} Риск накрутки — вероятностная оценка по статистическим признакам, а не
          обвинение продавца.
        </p>
      </div>
    </section>
  );
}

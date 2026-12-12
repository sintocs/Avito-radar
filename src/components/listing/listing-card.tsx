import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Info,
  MapPin,
  ShieldAlert,
  Star,
  Target,
  TriangleAlert,
  Truck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { RiskBadge } from "@/components/ui/level-badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import { severityTone, toneText } from "@/components/ui/tone";
import { CATEGORIES, CONDITIONS, DELIVERY_TYPES } from "@/lib/constants";
import type { ListingWithAnalysis } from "@/lib/types";
import { cn, formatDate, formatPrice, reviewsLabel } from "@/lib/utils";

export interface ListingCardProps {
  item: ListingWithAnalysis;
  /** Исходный запрос, чтобы вернуть пользователя в тот же поиск. */
  query?: string;
  className?: string;
}

function detailHref(id: string, query?: string): string {
  return query ? `/listing/${id}?q=${encodeURIComponent(query)}` : `/listing/${id}`;
}

function deltaLabel(deltaPercent: number): string {
  const value = Math.abs(Math.round(deltaPercent));
  if (deltaPercent < 0) return `−${value}% к медиане`;
  if (deltaPercent > 0) return `+${value}% к медиане`;
  return "в пределах медианы";
}

/** Карточка объявления для выдачи и профиля продавца. */
export function ListingCard({ item, query, className }: ListingCardProps) {
  const { listing, seller, analysis, sellerAnalysis } = item;
  const href = detailHref(listing.id, query);
  const image = listing.images[0];
  const condition = CONDITIONS[listing.condition];
  const delivery = DELIVERY_TYPES[listing.delivery];
  const category = CATEGORIES[listing.category];
  const topWarning = analysis.warnings[0];
  const warningTone = topWarning ? severityTone(topWarning.severity) : "success";
  const WarningIcon =
    topWarning?.severity === "high"
      ? ShieldAlert
      : topWarning?.severity === "medium"
        ? TriangleAlert
        : Info;
  const priceDelta = analysis.price.level !== "unknown" ? deltaLabel(analysis.price.deltaPercent) : null;
  const priceTone =
    analysis.price.level === "below" && analysis.price.deltaPercent <= -35
      ? "text-danger"
      : analysis.price.level === "below"
        ? "text-success"
        : analysis.price.level === "above"
          ? "text-warning"
          : "text-muted";

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-lift",
        className,
      )}
    >
      <Link
        href={href}
        aria-label={`Открыть объявление: ${listing.title}`}
        className="relative block aspect-[4/3] overflow-hidden bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 36vw, (min-width: 640px) 46vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.025]"
          />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(120%_100%_at_20%_0%,rgb(var(--accent)/0.12),transparent_60%),radial-gradient(100%_100%_at_100%_100%,rgb(var(--signal)/0.14),transparent_55%)] text-muted">
            <ImageOff className="h-7 w-7" aria-hidden="true" />
            <span className="text-xs font-medium">Без фото</span>
          </span>
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F14]/60 via-[#0B0F14]/0 to-[#0B0F14]/15"
        />
        <span className="absolute left-3 top-3 rounded-full border border-white/25 bg-surface/95 p-1 shadow-card backdrop-blur-sm">
          <ScoreRing score={analysis.overallScore} size="sm" label={analysis.label} />
        </span>
        <span className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
          <Badge
            tone="neutral"
            size="sm"
            className="border-white/25 bg-white/90 text-[#14181F] backdrop-blur-sm"
          >
            {condition.short}
          </Badge>
        </span>
        <span className="absolute bottom-3 right-3">
          <Badge tone="neutral" size="sm" className="border-white/20 bg-[#0B0F14]/55 text-white backdrop-blur-sm">
            {category.label}
          </Badge>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 font-display text-[1.02rem] font-semibold leading-snug tracking-tight">
            <Link
              href={href}
              className="line-clamp-2 break-words transition-colors duration-150 hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {listing.title}
            </Link>
          </h3>
          <p className="shrink-0 text-right font-display text-[1.05rem] font-bold leading-tight tracking-tight tabular-nums">
            {formatPrice(listing.price)}
          </p>
        </div>

        <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.68rem] text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {listing.city}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatDate(listing.publishedAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Truck className="h-3 w-3" aria-hidden="true" />
            {delivery.short}
          </span>
        </p>

        <p className="mt-2.5 line-clamp-2 break-words text-[0.8rem] leading-relaxed text-muted">
          {listing.description}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.68rem]">
          {query ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/20 bg-accent-soft/70 px-2 py-0.5 font-medium text-accent-strong">
              <Target className="h-3 w-3" aria-hidden="true" />
              Соответствие {analysis.relevance.score}
            </span>
          ) : null}
          {priceDelta ? <span className={cn("font-medium", priceTone)}>{priceDelta}</span> : null}
        </div>

        <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-border bg-surface-muted/45 px-2.5 py-2">
          <SellerAvatar name={seller.name} size="sm" verified={seller.isVerified} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.76rem] font-medium">
              <Link
                href={`/seller/${seller.id}`}
                className="rounded-sm transition-colors hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {seller.name}
              </Link>
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.64rem] text-muted">
              <span className="inline-flex items-center gap-0.5">
                <Star className="h-2.5 w-2.5 fill-warning text-warning" aria-hidden="true" />
                {seller.rating.toFixed(1).replace(".", ",")}
              </span>
              <span aria-hidden="true">·</span>
              <span>{reviewsLabel(seller.reviewsCount)}</span>
              <span aria-hidden="true">·</span>
              <span>Доверие {sellerAnalysis.trustScore}</span>
            </p>
          </div>
          <RiskBadge level={sellerAnalysis.fraud.level} short size="sm" className="shrink-0" />
        </div>

        {analysis.explanation.length > 0 ? (
          <ul className="mt-2.5 space-y-1">
            {analysis.explanation.slice(0, 3).map((text) => (
              <li key={text} className="flex items-start gap-1.5 text-[0.7rem] leading-snug text-foreground/75">
                <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent/70" />
                <span className="line-clamp-1" title={text}>
                  {text}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto border-t border-border/80 pt-3">
          <div className="flex items-end justify-between gap-3">
            {topWarning ? (
              <p className={cn("flex min-w-0 items-start gap-1.5 text-[0.68rem] leading-snug", toneText[warningTone])}>
                <WarningIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="line-clamp-2">
                  {topWarning.title}
                  {analysis.warnings.length > 1 ? ` · ещё ${analysis.warnings.length - 1}` : ""}
                </span>
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-[0.68rem] font-medium text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Предупреждений нет
              </p>
            )}
            <Link
              href={href}
              className="relative inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full text-[0.72rem] font-semibold text-accent-strong transition-colors after:absolute after:-inset-x-1 after:-inset-y-0.5 after:content-[''] hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Разбор
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <a
            href={listing.url}
            target="_blank"
            rel="noopener noreferrer"
            title={
              listing.source === "demo"
                ? "Откроется Avito. В демо-режиме ссылка ведёт на поиск по названию товара."
                : "Откроется Avito. Ссылка ведёт на оригинальное объявление продавца."
            }
            aria-label={`Купить на Avito: ${listing.title} (откроется в новой вкладке)`}
            className={buttonClasses({
              variant: "secondary",
              size: "sm",
              fullWidth: true,
              className: "mt-2.5 text-accent-strong",
            })}
          >
            Купить на Avito
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}

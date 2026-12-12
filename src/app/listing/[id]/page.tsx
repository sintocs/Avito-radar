import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Info, MapPin, ShieldCheck, Truck } from "lucide-react";

import { DescriptionSection, PhotosSection } from "@/components/listing/description-section";
import { FactorBreakdown } from "@/components/listing/factor-breakdown";
import { ListingGallery } from "@/components/listing/listing-gallery";
import { PriceAnalysisSection } from "@/components/listing/price-analysis";
import { PriceBox } from "@/components/listing/price-box";
import { PurchaseCta } from "@/components/listing/purchase-cta";
import { ScorePanel } from "@/components/listing/score-panel";
import { SellerCard } from "@/components/listing/seller-card";
import { WarningsList } from "@/components/listing/warnings-list";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RiskBadge } from "@/components/ui/level-badge";
import { SellerAvatar } from "@/components/ui/seller-avatar";
import { CATEGORIES, CONDITIONS, DELIVERY_TYPES, DISCLAIMER_SHORT } from "@/lib/constants";
import { searchHref } from "@/lib/search-params";
import { formatDate, formatNumber, reviewsLabel } from "@/lib/utils";
import { getListingDetail } from "@/server/services/catalog";

export const dynamic = "force-dynamic";

const getListing = cache((id: string, q?: string) => getListingDetail(id, q));

interface ListingPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params, searchParams }: ListingPageProps): Promise<Metadata> {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const item = await getListing(id, firstParam(query.q));

  if (!item) {
    return { title: "Объявление не найдено" };
  }

  const description = item.listing.description.replace(/\s+/g, " ").trim().slice(0, 160);
  return {
    title: `${item.listing.title} — разбор объявления`,
    description,
    openGraph: {
      title: item.listing.title,
      description,
    },
  };
}

export default async function ListingPage({ params, searchParams }: ListingPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const q = firstParam(query.q)?.trim() || undefined;
  const item = await getListing(id, q);

  if (!item) notFound();

  const { listing, seller, analysis, sellerAnalysis } = item;
  const backHref = q ? searchHref({ q }) : "/search";
  const condition = CONDITIONS[listing.condition];
  const delivery = DELIVERY_TYPES[listing.delivery];
  const category = CATEGORIES[listing.category];

  return (
    <section className="container-page py-6 sm:py-8">
      <Link
        href={backHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-1 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {q ? "Назад к поиску" : "Ко всем объявлениям"}
      </Link>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="accent" dot>
            {listing.source === "demo" ? "Демо-объявление" : "Avito"}
          </Badge>
          <Badge tone="neutral">{condition.label}</Badge>
          <Badge tone="neutral">{category.label}</Badge>
        </div>
        <h1 className="mt-3 max-w-4xl break-words font-display text-[1.9rem] font-bold leading-[1.1] tracking-[-0.04em] sm:text-[2.5rem]">
          {listing.title}
        </h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.82rem] text-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {listing.city}
            {listing.region ? `, ${listing.region}` : ""}
          </span>
          <span aria-hidden="true">·</span>
          <span>Опубликовано {formatDate(listing.publishedAt)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            {delivery.label}
          </span>
          {listing.viewsCount ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {formatNumber(listing.viewsCount)} просмотров
              </span>
            </>
          ) : null}
        </p>
        {q ? (
          <p className="mt-2 line-clamp-2 text-[0.72rem] leading-relaxed text-muted">
            Соответствие оценено для запроса «{q}».
          </p>
        ) : null}
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-1 lg:row-start-1">
          <ListingGallery images={listing.images} title={listing.title} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <ScorePanel analysis={analysis} />
          <PriceBox listing={listing} price={analysis.price} />
          <Card className="p-3.5">
            <div className="flex items-center gap-2.5">
              <SellerAvatar name={seller.name} size="sm" verified={seller.isVerified} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.78rem] font-medium">
                  <Link
                    href={`/seller/${seller.id}`}
                    className="rounded-sm transition-colors hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {seller.name}
                  </Link>
                </p>
                <p className="text-[0.64rem] text-muted">
                  {seller.rating.toFixed(1).replace(".", ",")} · {reviewsLabel(seller.reviewsCount)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-[1.05rem] font-bold leading-none tabular-nums">
                  {sellerAnalysis.trustScore}
                  <span className="ml-0.5 text-[0.6rem] font-medium text-muted">/ 100</span>
                </p>
                <p className="mt-1 text-[0.62rem] uppercase tracking-[0.08em] text-muted">доверие</p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-[0.62rem] text-muted">
              <span>Риск накрутки: {sellerAnalysis.fraud.riskScore} / 100</span>
              <RiskBadge kind="fraud" level={sellerAnalysis.fraud.level} short size="sm" />
            </div>
          </Card>
        </aside>

        <div className="space-y-5 lg:col-start-1 lg:row-start-2">
          <WarningsList warnings={analysis.warnings} />
          <SellerCard seller={seller} analysis={sellerAnalysis} demo={listing.source === "demo"} />
          <FactorBreakdown breakdown={analysis.breakdown} overallScore={analysis.overallScore} />
          <PriceAnalysisSection listing={listing} price={analysis.price} />
          <DescriptionSection item={item} query={q} />
          <PhotosSection item={item} />

          <Card className="border-accent/20 bg-accent-soft/30 p-5">
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-strong" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight">Проверьте перед сделкой</h2>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-foreground/75">{DISCLAIMER_SHORT}</p>
                <ul className="mt-3 space-y-1.5">
                  {[
                    "Не переводите предоплату незнакомому продавцу.",
                    "Проверяйте товар при встрече и сверяйте серийные номера.",
                    "Оценка Радара — ориентир, а не гарантия безопасности.",
                  ].map((text) => (
                    <li key={text} className="flex items-start gap-2 text-[0.74rem] leading-relaxed text-foreground/75">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-strong" aria-hidden="true" />
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-6">
        <PurchaseCta
          listing={listing}
          seller={seller}
          backHref={backHref}
          backLabel={q ? "К результатам поиска" : "Ко всем объявлениям"}
        />
      </div>
    </section>
  );
}

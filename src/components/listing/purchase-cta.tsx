import Link from "next/link";
import { ExternalLink, ShieldCheck, ShoppingBag } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Listing, Seller } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export interface PurchaseCtaProps {
  listing: Listing;
  seller: Seller;
  /** Ссылка назад к выдаче или каталогу. */
  backHref: string;
  backLabel?: string;
}

/**
 * Нижний блок покупки: ведёт на Avito, но не имитирует оплату.
 * Сделка и платёж остаются на стороне площадки.
 */
export function PurchaseCta({
  listing,
  seller,
  backHref,
  backLabel = "К результатам поиска",
}: PurchaseCtaProps) {
  return (
    <Card className="relative overflow-hidden border-accent/25 bg-accent-soft/35 p-5 sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-radar opacity-60"
      />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-surface text-accent-strong shadow-sm">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="eyebrow">Покупка</p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight sm:text-2xl">
              Купить на Avito
            </h2>
            <p className="mt-1.5 max-w-2xl text-[0.8rem] leading-relaxed text-muted">
              Откроется площадка Avito, где можно связаться с продавцом «{seller.name}» и
              оформить сделку. Радар не принимает оплату и не хранит платёжные данные.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
          <p className="font-display text-[1.6rem] font-bold leading-none tracking-tight tabular-nums">
            {formatPrice(listing.price)}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <a
              href={listing.url}
              target="_blank"
              rel="noopener noreferrer"
              title="Откроется Avito. В демо-режиме ссылка ведёт на поиск по названию товара."
              aria-label={`Купить на Avito: ${listing.title} (откроется в новой вкладке)`}
              className={buttonClasses({ size: "md", className: "w-full sm:w-auto" })}
            >
              Купить на Avito
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href={backHref}
              className={buttonClasses({
                variant: "secondary",
                size: "md",
                className: "w-full sm:w-auto",
              })}
            >
              {backLabel}
            </Link>
          </div>
        </div>
      </div>

      <p className="relative mt-4 flex items-start gap-1.5 border-t border-accent/15 pt-3 text-[0.66rem] leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
        <span>
          Оплата и оформление происходят на Avito. Проверяйте товар и продавца до сделки.
          {listing.source === "demo"
            ? " В демо-режиме ссылка ведёт на поиск Avito по названию товара, а не на реальное объявление."
            : " Ссылка ведёт на оригинальное объявление продавца."}
        </span>
      </p>
    </Card>
  );
}

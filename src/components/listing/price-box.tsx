import { ExternalLink, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Listing, PriceAnalysis } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

export interface PriceBoxProps {
  listing: Listing;
  price: PriceAnalysis;
  className?: string;
}

/** Цена, рыночный ориентир и переход на Avito в липкой карточке. */
export function PriceBox({ listing, price, className }: PriceBoxProps) {
  const unknown = price.level === "unknown" || price.benchmark <= 0;
  const tooCheap = price.level === "below" && price.deltaPercent <= -35;
  const delta =
    price.level === "below"
      ? `−${Math.abs(Math.round(price.deltaPercent))}% к медиане`
      : price.level === "above"
        ? `+${Math.round(price.deltaPercent)}% к медиане`
        : "в пределах медианы";

  return (
    <Card className={cn("p-5", className)}>
      <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-muted">Цена</p>
      <p className="mt-1.5 font-display text-[1.85rem] font-bold leading-none tracking-[-0.04em] tabular-nums text-tabular">
        {formatPrice(listing.price)}
      </p>

      {unknown ? (
        <p className="mt-2 text-[0.72rem] leading-relaxed text-muted">
          Недостаточно данных о рыночной цене — сравнение с рынком не выполнялось.
        </p>
      ) : (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="text-[0.72rem] text-muted">Медиана {formatPrice(price.benchmark)}</span>
          <Badge tone={tooCheap ? "danger" : price.level === "below" ? "success" : price.level === "above" ? "warning" : "neutral"} size="sm">
            {delta}
          </Badge>
        </div>
      )}

      {tooCheap ? (
        <div className="mt-3 flex gap-2 rounded-xl border border-danger/25 bg-danger-soft/50 p-2.5 text-danger">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p className="text-[0.7rem] leading-relaxed">
            Слишком низкая цена — повод внимательно проверить продавца и товар.
          </p>
        </div>
      ) : null}

      <a
        href={listing.url}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses({ variant: "secondary", size: "md", fullWidth: true, className: "mt-4" })}
      >
        Открыть на Avito
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
      <p className="mt-2 text-[0.64rem] leading-relaxed text-muted">
        {listing.source === "demo"
          ? "В демо-режиме ссылка ведёт на поиск Avito по названию товара, а не на реальное объявление."
          : "Ссылка ведёт на оригинальное объявление продавца."}
      </p>
    </Card>
  );
}

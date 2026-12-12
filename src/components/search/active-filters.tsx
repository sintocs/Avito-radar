import Link from "next/link";
import { X } from "lucide-react";

import {
  CATEGORIES,
  CONDITIONS,
  DELIVERY_TYPES,
  PUBLISHED_WITHIN_OPTIONS,
  RADIUS_OPTIONS,
  SELLER_RATING_OPTIONS,
} from "@/lib/constants";
import { searchHref } from "@/lib/search-params";
import type { SearchFilters } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

interface FilterChip {
  key: string;
  label: string;
  href: string;
}

function buildChips(filters: SearchFilters): FilterChip[] {
  const chips: FilterChip[] = [];

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const label =
      filters.minPrice !== undefined && filters.maxPrice !== undefined
        ? `Цена: ${formatPrice(filters.minPrice)} — ${formatPrice(filters.maxPrice)}`
        : filters.maxPrice !== undefined
          ? `Цена до ${formatPrice(filters.maxPrice)}`
          : `Цена от ${formatPrice(filters.minPrice ?? 0)}`;
    chips.push({
      key: "price",
      label,
      href: searchHref(filters, { page: 1, minPrice: undefined, maxPrice: undefined }),
    });
  }

  if (filters.city) {
    const radius = filters.radiusKm && filters.radiusKm > 0
      ? `, ${RADIUS_OPTIONS.find((option) => option.value === filters.radiusKm)?.label.toLowerCase() ?? `${filters.radiusKm} км`}`
      : "";
    chips.push({
      key: "city",
      label: `${filters.city}${radius}`,
      href: searchHref(filters, { page: 1, city: undefined, radiusKm: undefined }),
    });
  }

  if (filters.condition) {
    chips.push({
      key: "condition",
      label: CONDITIONS[filters.condition].short,
      href: searchHref(filters, { page: 1, condition: undefined }),
    });
  }

  if (filters.category) {
    chips.push({
      key: "category",
      label: CATEGORIES[filters.category].label,
      href: searchHref(filters, { page: 1, category: undefined }),
    });
  }

  if (filters.delivery) {
    chips.push({
      key: "delivery",
      label: DELIVERY_TYPES[filters.delivery].short,
      href: searchHref(filters, { page: 1, delivery: undefined }),
    });
  }

  if (filters.minSellerRating !== undefined) {
    const option = SELLER_RATING_OPTIONS.find((item) => item.value === filters.minSellerRating);
    chips.push({
      key: "rating",
      label: `Рейтинг: ${option?.label ?? `${filters.minSellerRating}+`}`,
      href: searchHref(filters, { page: 1, minSellerRating: undefined }),
    });
  }

  if (filters.publishedWithinDays !== undefined) {
    const option = PUBLISHED_WITHIN_OPTIONS.find((item) => item.value === filters.publishedWithinDays);
    chips.push({
      key: "published",
      label: option?.label ?? `За ${filters.publishedWithinDays} дн.`,
      href: searchHref(filters, { page: 1, publishedWithinDays: undefined }),
    });
  }

  return chips;
}

export interface ActiveFiltersProps {
  filters: SearchFilters;
}

/** Активные фильтры-чипы: каждая ссылка убирает только свой параметр. */
export function ActiveFilters({ filters }: ActiveFiltersProps) {
  const chips = buildChips(filters);
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[0.68rem] font-medium text-muted">Выбрано:</span>
      {chips.map((chip) => (
        <Link
          key={chip.key}
          href={chip.href}
          aria-label={`Убрать фильтр: ${chip.label}`}
          className="relative inline-flex min-h-8 items-center gap-1 rounded-full border border-accent/25 bg-accent-soft/55 px-2.5 py-1 text-[0.68rem] font-medium text-accent-strong transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {chip.label}
          <X className="h-3 w-3" aria-hidden="true" />
        </Link>
      ))}
      <Link
        href={searchHref({ q: filters.q })}
        className="ml-1 inline-flex min-h-11 items-center rounded-full px-2 text-[0.68rem] font-medium text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        Сбросить всё
      </Link>
    </div>
  );
}

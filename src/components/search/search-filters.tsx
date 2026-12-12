import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { Button, buttonClasses } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  CATEGORIES,
  CITY_OPTIONS,
  CONDITIONS,
  DELIVERY_TYPES,
  PUBLISHED_WITHIN_OPTIONS,
  RADIUS_OPTIONS,
  SELLER_RATING_OPTIONS,
} from "@/lib/constants";
import type { SearchFilters } from "@/lib/types";

export interface SearchFiltersFormProps {
  /** Эффективные значения: включают город/цену, распознанные из запроса. */
  filters: SearchFilters;
  /** Ссылка «Сбросить» с сохранением только q. */
  resetHref: string;
  idPrefix: string;
}

const labelClass = "text-[0.72rem] font-medium text-muted";

export function SearchFiltersForm({ filters, resetHref, idPrefix }: SearchFiltersFormProps) {
  const radiusDisabled = !filters.city;
  const advancedActive =
    filters.delivery !== undefined ||
    filters.minSellerRating !== undefined ||
    filters.publishedWithinDays !== undefined;

  return (
    <form action="/search" method="get" aria-label="Фильтры поиска" className="space-y-5">
      {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
      {filters.sort && filters.sort !== "relevance" ? <input type="hidden" name="sort" value={filters.sort} /> : null}

      <div>
        <p className="text-[0.78rem] font-semibold text-foreground">Цена</p>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-minPrice`} className={labelClass}>
              От, ₽
            </Label>
            <Input
              id={`${idPrefix}-minPrice`}
              name="minPrice"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="30 000"
              defaultValue={filters.minPrice ?? ""}
              className="h-11 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-maxPrice`} className={labelClass}>
              До, ₽
            </Label>
            <Input
              id={`${idPrefix}-maxPrice`}
              name="maxPrice"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="45 000"
              defaultValue={filters.maxPrice ?? ""}
              className="h-11 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-city`} className={labelClass}>
          Город
        </Label>
        <Select
          id={`${idPrefix}-city`}
          name="city"
          defaultValue={filters.city ?? ""}
          className="h-11 text-sm"
          aria-describedby={`${idPrefix}-radius-hint`}
        >
          <option value="">Любой город</option>
          {CITY_OPTIONS.map((city) => (
            <option key={city.value} value={city.value}>
              {city.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-radiusKm`} className={labelClass}>
          Радиус поиска
        </Label>
        <Select
          id={`${idPrefix}-radiusKm`}
          name="radiusKm"
          defaultValue={filters.city ? (filters.radiusKm ?? 0) : ""}
          disabled={radiusDisabled}
          className="h-11 text-sm"
          aria-describedby={`${idPrefix}-radius-hint`}
        >
          {!filters.city ? <option value="">Сначала выберите город</option> : null}
          {RADIUS_OPTIONS.map((radius) => (
            <option key={radius.value} value={radius.value}>
              {radius.label}
            </option>
          ))}
        </Select>
        <p id={`${idPrefix}-radius-hint`} className="text-[0.65rem] leading-relaxed text-muted">
          {radiusDisabled ? "Радиус работает вместе с городом." : "Можно искать только в городе или в радиусе от него."}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-condition`} className={labelClass}>
          Состояние
        </Label>
        <Select
          id={`${idPrefix}-condition`}
          name="condition"
          defaultValue={filters.condition ?? ""}
          className="h-11 text-sm"
        >
          <option value="">Любое состояние</option>
          {Object.entries(CONDITIONS).map(([value, meta]) => (
            <option key={value} value={value}>
              {meta.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-category`} className={labelClass}>
          Категория
        </Label>
        <Select
          id={`${idPrefix}-category`}
          name="category"
          defaultValue={filters.category ?? ""}
          className="h-11 text-sm"
        >
          <option value="">Все категории</option>
          {Object.entries(CATEGORIES).map(([value, meta]) => (
            <option key={value} value={value}>
              {meta.label}
            </option>
          ))}
        </Select>
      </div>

      <details open={advancedActive} className="group rounded-2xl border border-border/80 bg-surface-muted/30 p-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-[0.78rem] font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden">
          Дополнительные фильтры
          <ChevronDown className="h-4 w-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
        </summary>

        <div className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-delivery`} className={labelClass}>
              Доставка
            </Label>
            <Select
              id={`${idPrefix}-delivery`}
              name="delivery"
              defaultValue={filters.delivery ?? ""}
              className="h-11 text-sm"
            >
              <option value="">Любой способ</option>
              {Object.entries(DELIVERY_TYPES).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-minSellerRating`} className={labelClass}>
              Рейтинг продавца
            </Label>
            <Select
              id={`${idPrefix}-minSellerRating`}
              name="minSellerRating"
              defaultValue={filters.minSellerRating ?? ""}
              className="h-11 text-sm"
            >
              <option value="">Любой рейтинг</option>
              {SELLER_RATING_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-publishedWithinDays`} className={labelClass}>
              Дата публикации
            </Label>
            <Select
              id={`${idPrefix}-publishedWithinDays`}
              name="publishedWithinDays"
              defaultValue={filters.publishedWithinDays ?? ""}
              className="h-11 text-sm"
            >
              <option value="">За любое время</option>
              {PUBLISHED_WITHIN_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </details>

      <div className="space-y-2 border-t border-border/80 pt-4">
        <Button type="submit" fullWidth>
          Применить фильтры
        </Button>
        <Link
          href={resetHref}
          className={buttonClasses({ variant: "ghost", size: "sm", fullWidth: true })}
        >
          Сбросить
        </Link>
      </div>
    </form>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Radar, Search, SlidersHorizontal } from "lucide-react";

import { SearchForm } from "@/components/home/search-form";
import { ListingCard } from "@/components/listing/listing-card";
import { ActiveFilters } from "@/components/search/active-filters";
import { FiltersDialog } from "@/components/search/filters-dialog";
import { SearchPagination } from "@/components/search/pagination";
import { RecognizedQuery } from "@/components/search/recognized-query";
import { SaveSearchButton } from "@/components/search/save-search-button";
import { SearchFiltersForm } from "@/components/search/search-filters";
import { SearchSummary } from "@/components/search/search-summary";
import { SortSelect } from "@/components/search/sort-select";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { POPULAR_QUERIES } from "@/lib/constants";
import { buildSearchQueryString, parseSearchFilters, searchHref } from "@/lib/search-params";
import type { SearchFilters } from "@/lib/types";
import { formatNumber, pluralize } from "@/lib/utils";
import { getCurrentUser } from "@/server/auth/session";
import { searchListings } from "@/server/services/catalog";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function countActiveFilters(filters: SearchFilters): number {
  return [
    filters.minPrice !== undefined || filters.maxPrice !== undefined,
    Boolean(filters.city),
    Boolean(filters.condition),
    Boolean(filters.category),
    Boolean(filters.delivery),
    filters.minSellerRating !== undefined,
    filters.publishedWithinDays !== undefined,
  ].filter(Boolean).length;
}

function canSaveSearch(filters: SearchFilters): boolean {
  return Boolean(
    filters.q.trim() ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.city ||
      filters.condition ||
      filters.category ||
      filters.delivery ||
      filters.minSellerRating !== undefined ||
      filters.publishedWithinDays !== undefined,
  );
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const filters = parseSearchFilters(await searchParams);
  const q = filters.q.trim();

  return {
    title: q ? `Поиск: ${q}` : "Все объявления",
    description: q
      ? `Объявления по запросу «${q}» с объяснимым баллом, сравнением цены и проверкой продавца.`
      : "Все объявления каталога с объяснимым баллом надёжности и проверкой отзывов продавца.",
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const filters = parseSearchFilters(params);
  const [result, user] = await Promise.all([searchListings(filters), getCurrentUser()]);

  const effectiveFilters: SearchFilters = {
    q: result.query.q,
    minPrice: result.query.minPrice,
    maxPrice: result.query.maxPrice,
    city: result.query.city,
    radiusKm: result.query.radiusKm,
    condition: result.query.condition,
    category: result.query.category,
    delivery: result.query.delivery,
    minSellerRating: result.query.minSellerRating,
    publishedWithinDays: result.query.publishedWithinDays,
    sort: result.query.sort,
    page: result.query.page,
  };

  const activeCount = countActiveFilters(filters);
  const resetHref = searchHref({ q: filters.q });
  const saveQueryString = buildSearchQueryString({ ...filters, page: undefined });
  const canSave = canSaveSearch(filters);
  const isAuthenticated = Boolean(user);
  const q = result.query.q;
  const hasResults = result.items.length > 0;

  return (
    <>
      <section className="relative overflow-hidden border-b border-border">
        <div aria-hidden="true" className="absolute inset-0 -z-20 bg-mesh opacity-80" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grid opacity-50 mask-fade-b" />
        <div className="container-page relative py-7 sm:py-9">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent" dot>
              {result.demo ? "Демо-каталог" : "Каталог объявлений"}
            </Badge>
            <span className="text-[0.7rem] text-muted">
              {formatNumber(result.total)} результатов · анализ в реальном времени
            </span>
          </div>

          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_29rem] lg:items-end">
            <div className="min-w-0">
              <p className="eyebrow">Поиск объявлений</p>
              <h1 className="mt-2 break-words font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[2.6rem] lg:text-[2.9rem]">
                {q ? `«${q}»` : "Все объявления"}
              </h1>
              <p className="mt-3 max-w-xl text-[0.9rem] leading-relaxed text-muted">
                {q
                  ? "Собрали подходящие предложения и объяснили, на что смотреть: цена, описание, фото, продавец и отзывы."
                  : result.demo
                    ? "Показываем весь демо-каталог. Введите запрос на естественном языке — Радар разберёт цену, город и категорию."
                    : "Показываем весь доступный каталог. Введите запрос на естественном языке — Радар разберёт цену, город и категорию."}
              </p>
            </div>
            <SearchForm
              id="search-page-search"
              defaultValue={q}
              placeholder="Например: iPhone 13 до 45 000 ₽"
              showChips={false}
              showHint={false}
              className="max-w-none"
            />
          </div>

          <div className="mt-5">
            <RecognizedQuery parsed={result.parsed} />
          </div>
        </div>
      </section>

      <section className="container-page py-6 sm:py-8">
        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-7">
          <aside className="hidden lg:block">
            <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain pr-1">
              <Card className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-sm font-semibold tracking-tight">
                    <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
                    Фильтры
                  </h2>
                  {activeCount > 0 ? (
                    <Badge tone="accent" size="sm">
                      {activeCount}
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-4">
                  <SearchFiltersForm filters={effectiveFilters} resetHref={resetHref} idPrefix="desktop-filters" />
                </div>
              </Card>
              <p className="mt-3 px-1 text-[0.65rem] leading-relaxed text-muted">
                Оценки автоматические и носят информационный характер. Проверяйте товар и продавца лично.
              </p>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight">
                  {hasResults ? "Результаты поиска" : "Ничего не нашлось"}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  {hasResults
                    ? `${formatNumber(result.total)} ${pluralize(result.total, ["объявление", "объявления", "объявлений"])} · страница ${result.page} из ${result.totalPages}`
                    : "Попробуйте изменить запрос или убрать часть фильтров."}
                </p>
              </div>
              {hasResults ? (
                <SaveSearchButton
                  queryString={saveQueryString}
                  isAuthenticated={isAuthenticated}
                  canSave={canSave}
                />
              ) : null}
            </div>

            <div className="mt-4">
              <SearchSummary result={result} />
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-2 sm:flex-1">
                <FiltersDialog activeCount={activeCount}>
                  <SearchFiltersForm filters={effectiveFilters} resetHref={resetHref} idPrefix="mobile-filters" />
                </FiltersDialog>
                <SortSelect
                  filters={effectiveFilters}
                  value={result.query.sort}
                  className="min-w-0 flex-1 sm:max-w-60"
                />
              </div>
              <p className="hidden text-[0.68rem] text-muted sm:block">
                Сортировка сохраняет выбранные фильтры
              </p>
            </div>

            <div className="mt-3">
              <ActiveFilters filters={filters} />
            </div>

            {hasResults ? (
              <>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {result.items.map((item) => (
                    <ListingCard key={item.listing.id} item={item} query={q} />
                  ))}
                </div>
                <div className="mt-7">
                  <SearchPagination filters={filters} page={result.page} totalPages={result.totalPages} />
                </div>
              </>
            ) : (
              <div className="mt-5">
                <EmptyState
                  icon={<Search />}
                  title="По этому запросу пока пусто"
                  description="Проверьте формулировку или снимите часть фильтров. Можно сохранить этот поиск и вернуться к нему позже — новые совпадения будут отмечены."
                  action={
                    <div className="flex flex-col items-center gap-4">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {activeCount > 0 ? (
                          <Link href={resetHref} className={buttonClasses({ size: "sm" })}>
                            Сбросить фильтры
                          </Link>
                        ) : null}
                        <Link
                          href="/search"
                          className={buttonClasses({ variant: "secondary", size: "sm" })}
                        >
                          <Radar className="h-4 w-4" aria-hidden="true" />
                          Все объявления
                        </Link>
                      </div>
                      <div>
                        <p className="mb-2 text-[0.68rem] font-medium uppercase tracking-[0.12em] text-muted">
                          Популярные запросы
                        </p>
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {POPULAR_QUERIES.slice(0, 4).map((query) => (
                            <Link
                              key={query}
                              href={searchHref({ q: query })}
                              className="relative inline-flex min-h-8 items-center rounded-full border border-border bg-surface px-3 py-1 text-[0.72rem] text-muted transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] hover:border-accent/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                              {query}
                            </Link>
                          ))}
                        </div>
                      </div>
                      {canSave ? (
                        <SaveSearchButton
                          queryString={saveQueryString}
                          isAuthenticated={isAuthenticated}
                          canSave={canSave}
                          className="items-center"
                        />
                      ) : null}
                    </div>
                  }
                  className="bg-surface/50"
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

import {
  CATEGORIES,
  CITY_OPTIONS,
  CONDITIONS,
  DELIVERY_TYPES,
  PUBLISHED_WITHIN_OPTIONS,
  RADIUS_OPTIONS,
  SORT_OPTIONS,
} from "./constants";
import type { SearchFilters, SortKey } from "./types";

export const DEFAULT_PAGE_SIZE = 12;

const citySet = new Set(CITY_OPTIONS.map((city) => city.value));
const conditionSet = new Set(Object.keys(CONDITIONS));
const categorySet = new Set(Object.keys(CATEGORIES));
const deliverySet = new Set(Object.keys(DELIVERY_TYPES));
const sortSet = new Set(SORT_OPTIONS.map((option) => option.value));
const publishedSet = new Set(PUBLISHED_WITHIN_OPTIONS.map((option) => option.value));
const radiusSet = new Set(RADIUS_OPTIONS.map((option) => option.value));

type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

function getRaw(input: RawParams, key: string): string | undefined {
  if (input instanceof URLSearchParams) return input.get(key) ?? undefined;
  const value = input[key];
  return Array.isArray(value) ? value[0] : value;
}

function numberParam(input: RawParams, key: string, options: { min?: number; max?: number; integer?: boolean } = {}) {
  const raw = getRaw(input, key)?.trim();
  if (!raw) return undefined;
  const normalized = raw.replace(/\s|_/g, "").replace(",", ".").replace(/[^\d.-]/g, "");
  if (!normalized) return undefined;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return undefined;
  if (options.integer && !Number.isInteger(value)) return undefined;
  if (options.min !== undefined && value < options.min) return undefined;
  if (options.max !== undefined && value > options.max) return undefined;
  return value;
}

/**
 * Разбирает query-параметры страницы поиска в безопасный типизированный объект.
 * Невалидные значения игнорируются, чтобы фильтры не ломали страницу.
 */
export function parseSearchFilters(input: RawParams): SearchFilters {
  const q = (getRaw(input, "q") ?? "").trim().slice(0, 200);
  const minPriceRaw = numberParam(input, "minPrice", { min: 0, max: 100_000_000, integer: true });
  const maxPriceRaw = numberParam(input, "maxPrice", { min: 0, max: 100_000_000, integer: true });
  const pricesSwapped = minPriceRaw !== undefined && maxPriceRaw !== undefined && minPriceRaw > maxPriceRaw;
  const minPrice = pricesSwapped ? maxPriceRaw : minPriceRaw;
  const maxPrice = pricesSwapped ? minPriceRaw : maxPriceRaw;

  const cityRaw = getRaw(input, "city")?.trim();
  const city = cityRaw && citySet.has(cityRaw) ? cityRaw : undefined;

  const radiusRaw = numberParam(input, "radiusKm", { min: 0, max: 500, integer: true });
  const radiusKm = radiusRaw !== undefined && radiusSet.has(radiusRaw) ? radiusRaw : undefined;

  const conditionRaw = getRaw(input, "condition")?.trim();
  const condition = conditionRaw && conditionSet.has(conditionRaw) ? (conditionRaw as SearchFilters["condition"]) : undefined;

  const categoryRaw = getRaw(input, "category")?.trim();
  const category = categoryRaw && categorySet.has(categoryRaw) ? (categoryRaw as SearchFilters["category"]) : undefined;

  const deliveryRaw = getRaw(input, "delivery")?.trim();
  const delivery = deliveryRaw && deliverySet.has(deliveryRaw) ? (deliveryRaw as SearchFilters["delivery"]) : undefined;

  const minSellerRating = numberParam(input, "minSellerRating", { min: 0, max: 5 });

  const publishedRaw = numberParam(input, "publishedWithinDays", { min: 1, max: 365, integer: true });
  const publishedWithinDays =
    publishedRaw !== undefined && publishedSet.has(publishedRaw as never) ? publishedRaw : undefined;

  const sortRaw = getRaw(input, "sort")?.trim();
  const sort: SortKey | undefined = sortRaw && sortSet.has(sortRaw as SortKey) ? (sortRaw as SortKey) : undefined;

  const pageRaw = numberParam(input, "page", { min: 1, max: 10_000, integer: true });

  return {
    q,
    minPrice,
    maxPrice,
    city,
    radiusKm,
    condition,
    category,
    delivery,
    minSellerRating,
    publishedWithinDays,
    sort,
    page: pageRaw ?? 1,
  };
}

/** Сериализует поисковые фильтры в query string без пустых и дефолтных значений. */
export function buildSearchQueryString(filters: SearchFilters): string {
  const params = new URLSearchParams();
  const append = (key: string, value: string | number | undefined) => {
    if (value === undefined || value === null || value === "") return;
    params.set(key, String(value));
  };

  if (filters.q.trim()) params.set("q", filters.q.trim());
  append("minPrice", filters.minPrice || undefined);
  append("maxPrice", filters.maxPrice || undefined);
  append("city", filters.city);
  append("radiusKm", filters.city ? filters.radiusKm : undefined);
  append("condition", filters.condition);
  append("category", filters.category);
  append("delivery", filters.delivery);
  append("minSellerRating", filters.minSellerRating);
  append("publishedWithinDays", filters.publishedWithinDays);
  append("sort", filters.sort && filters.sort !== "relevance" ? filters.sort : undefined);
  append("page", filters.page && filters.page > 1 ? filters.page : undefined);

  return params.toString();
}

export function searchHref(filters: SearchFilters, overrides: Partial<SearchFilters> = {}): string {
  const query = buildSearchQueryString({ ...filters, ...overrides });
  return query ? `/search?${query}` : "/search";
}

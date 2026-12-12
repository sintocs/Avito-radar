import { CATEGORIES, CITY_OPTIONS, CONDITIONS } from "../../lib/constants";
import type {
  Listing,
  ListingAnalysis,
  ListingWithAnalysis,
  NormalizedSearch,
  ParsedQuery,
  SearchFacets,
  SearchFacetOption,
  SearchFilters,
  SearchResult,
  SearchSummary,
  Seller,
  SellerAnalysis,
  SellerProfile,
  SellerReview,
  SortKey,
} from "../../lib/types";
import { getDataMode, getProviderMaxPages, isAvitoProviderEnabled } from "../config";
import type { CatalogData } from "../data/types";
import { loadDatabaseCatalog } from "../data/load";
import { getDemoDataset } from "../demo/data";
import { calculateMedian } from "../analysis/price";
import { parseQuery } from "../analysis/query-parser";
import { evaluateRelevance, passesRelevanceFilter } from "../analysis/relevance";
import { analyzeSeller } from "../analysis/seller-trust";
import { analyzeListing } from "../analysis/listing-score";
import { stemTokenize } from "../analysis/text";
import { getListingProvider } from "../providers";
import { ProviderNotConfiguredError, type ListingProvider } from "../providers/types";
import { enrichProviderMarketPrices } from "./provider-market";
import {
  getProviderRegistryData,
  rememberProviderData,
} from "./provider-registry";

const PER_PAGE = 12;
const DAY_MS = 86_400_000;

export interface CatalogOptions {
  provider?: ListingProvider;
  bypassProviderCache?: boolean;
  now?: Date;
}

export interface CollectedMatchingListings {
  data: CatalogData;
  normalized: NormalizedSearch;
  parsed: ParsedQuery;
  items: ListingWithAnalysis[];
  startedAt: number;
}

interface Position {
  lat: number;
  lng: number;
}

export function haversineDistanceKm(first: Position, second: Position): number {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(second.lat - first.lat);
  const dLng = toRadians(second.lng - first.lng);
  const lat1 = toRadians(first.lat);
  const lat2 = toRadians(second.lat);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

function cityCenter(city: string): Position | null {
  const option = CITY_OPTIONS.find((item) => item.value === city);
  return option ? { lat: option.lat, lng: option.lng } : null;
}

function formatRub(value: number): string {
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value)} ₽`;
}

function mergeNotes(
  parsed: ParsedQuery,
  normalized: NormalizedSearch,
  filters: SearchFilters,
): string[] {
  const notes = parsed.notes.filter((note) => {
    if ((filters.minPrice !== undefined || filters.maxPrice !== undefined) && note.startsWith("Учитываем цену")) {
      return false;
    }
    if (filters.city && note.startsWith("Город:")) return false;
    if (filters.condition && note.startsWith("Состояние:")) return false;
    if (filters.category && note.startsWith("Категория:")) return false;
    return true;
  });

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    if (normalized.minPrice !== undefined && normalized.maxPrice !== undefined) {
      notes.unshift(
        `Учитываем цену от ${formatRub(normalized.minPrice)} до ${formatRub(normalized.maxPrice)}`,
      );
    } else if (normalized.maxPrice !== undefined) {
      notes.unshift(`Учитываем цену до ${formatRub(normalized.maxPrice)}`);
    } else if (normalized.minPrice !== undefined) {
      notes.unshift(`Учитываем цену от ${formatRub(normalized.minPrice)}`);
    }
  }
  if (filters.city) notes.unshift(`Город: ${filters.city}`);
  if (filters.condition) notes.unshift(`Состояние: ${CONDITIONS[filters.condition].short.toLowerCase()}`);
  if (filters.category) notes.unshift(`Категория: ${CATEGORIES[filters.category].label}`);

  return [...new Set(notes)];
}

function normalizeSearch(filters: SearchFilters): { normalized: NormalizedSearch; parsed: ParsedQuery } {
  const q = (filters.q ?? "").trim().slice(0, 200);
  const parsed = parseQuery(q);
  const city = filters.city ?? parsed.city;
  const normalized: NormalizedSearch = {
    q,
    minPrice: filters.minPrice ?? parsed.minPrice,
    maxPrice: filters.maxPrice ?? parsed.maxPrice,
    city,
    radiusKm: filters.radiusKm ?? (city ? 0 : undefined),
    condition: filters.condition ?? parsed.condition,
    category: filters.category ?? parsed.category,
    delivery: filters.delivery,
    minSellerRating: filters.minSellerRating,
    publishedWithinDays: filters.publishedWithinDays,
    sort: filters.sort ?? "relevance",
    page: filters.page && filters.page > 0 ? filters.page : 1,
    perPage: PER_PAGE,
  };
  return { normalized, parsed: { ...parsed, notes: mergeNotes(parsed, normalized, filters) } };
}

function matchesDelivery(delivery: SearchFilters["delivery"], listingDelivery: string): boolean {
  if (!delivery) return true;
  if (delivery === "delivery") return listingDelivery === "delivery" || listingDelivery === "both";
  if (delivery === "pickup") return listingDelivery === "pickup" || listingDelivery === "both";
  return listingDelivery === "both";
}

function matchesCityRadius(
  listing: Listing,
  city: string | undefined,
  radiusKm: number | undefined,
): boolean {
  if (!city) return true;
  if (radiusKm && radiusKm > 0) {
    const center = cityCenter(city);
    if (!center) return listing.city === city;
    // Провайдер может не отдавать координаты: в этом случае доверяем
    // городу из ответа, иначе радиус-фильтр ошибочно отсечёт всю выдачу.
    if (!listing.coordinates) return listing.city === city;
    return haversineDistanceKm(center, listing.coordinates) <= radiusKm;
  }
  return listing.city === city;
}

function comparablePricesFor(listing: Listing, allListings: Listing[]): number[] {
  if (listing.marketPrice) return [];
  const ownTokens = new Set(stemTokenize(listing.title));
  if (ownTokens.size === 0) return [];
  const prices = allListings
    .filter((other) => other.id !== listing.id && other.category === listing.category)
    .filter((other) => {
      const otherTokens = new Set(stemTokenize(other.title));
      let intersection = 0;
      for (const token of ownTokens) if (otherTokens.has(token)) intersection += 1;
      const union = ownTokens.size + otherTokens.size - intersection;
      return union > 0 && intersection / union >= 0.34;
    })
    .map((other) => other.marketPrice ?? other.price);
  return prices.length >= 3 ? prices : [];
}

function sortAnalyses(items: ListingWithAnalysis[], sort: SortKey): ListingWithAnalysis[] {
  const result = [...items];
  const dateValue = (item: ListingWithAnalysis) => new Date(item.listing.publishedAt).getTime();
  const relevanceValue = (item: ListingWithAnalysis) =>
    item.analysis.relevance.score * 0.6 + item.analysis.overallScore * 0.4;

  switch (sort) {
    case "price_asc":
      result.sort((a, b) => a.listing.price - b.listing.price || dateValue(b) - dateValue(a));
      break;
    case "price_desc":
      result.sort((a, b) => b.listing.price - a.listing.price || dateValue(b) - dateValue(a));
      break;
    case "newest":
      result.sort((a, b) => dateValue(b) - dateValue(a) || b.analysis.overallScore - a.analysis.overallScore);
      break;
    case "seller":
      result.sort(
        (a, b) =>
          b.sellerAnalysis.trustScore - a.sellerAnalysis.trustScore ||
          a.sellerAnalysis.fraud.riskScore - b.sellerAnalysis.fraud.riskScore ||
          relevanceValue(b) - relevanceValue(a),
      );
      break;
    case "review_safety":
      result.sort(
        (a, b) =>
          a.sellerAnalysis.fraud.riskScore - b.sellerAnalysis.fraud.riskScore ||
          b.sellerAnalysis.trustScore - a.sellerAnalysis.trustScore ||
          dateValue(b) - dateValue(a),
      );
      break;
    case "relevance":
    default:
      result.sort(
        (a, b) =>
          relevanceValue(b) - relevanceValue(a) ||
          dateValue(b) - dateValue(a) ||
          b.analysis.overallScore - a.analysis.overallScore,
      );
      break;
  }
  return result;
}

function buildFacets(items: ListingWithAnalysis[]): SearchFacets {
  const cityCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  const conditionCounts = new Map<string, number>();

  for (const item of items) {
    cityCounts.set(item.listing.city, (cityCounts.get(item.listing.city) ?? 0) + 1);
    categoryCounts.set(item.listing.category, (categoryCounts.get(item.listing.category) ?? 0) + 1);
    conditionCounts.set(item.listing.condition, (conditionCounts.get(item.listing.condition) ?? 0) + 1);
  }

  const toOptions = (
    counts: Map<string, number>,
    labelOf: (value: string) => string,
  ): SearchFacetOption[] =>
    [...counts.entries()]
      .map(([value, count]) => ({ value, label: labelOf(value), count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ru"));

  return {
    cities: toOptions(cityCounts, (value) => value),
    categories: toOptions(categoryCounts, (value) => CATEGORIES[value as keyof typeof CATEGORIES]?.label ?? value),
    conditions: toOptions(conditionCounts, (value) => CONDITIONS[value as keyof typeof CONDITIONS]?.label ?? value),
  };
}

function buildSummary(items: ListingWithAnalysis[]): SearchSummary {
  if (items.length === 0) {
    return { total: 0, medianPrice: 0, minPrice: 0, maxPrice: 0, lowRiskShare: 0, averageScore: 0 };
  }
  const prices = items.map((item) => item.listing.price);
  const sellers = new Set<string>();
  const lowRiskSellers = new Set<string>();
  for (const item of items) {
    sellers.add(item.seller.id);
    if (item.sellerAnalysis.fraud.level === "low") lowRiskSellers.add(item.seller.id);
  }
  const averageScore = items.reduce((sum, item) => sum + item.analysis.overallScore, 0) / items.length;
  return {
    total: items.length,
    medianPrice: Math.round(calculateMedian(prices)),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    lowRiskShare: sellers.size > 0 ? Math.round((lowRiskSellers.size / sellers.size) * 100) : 0,
    averageScore: Math.round(averageScore),
  };
}

async function loadCatalogData(): Promise<CatalogData> {
  if (getDataMode() === "database") return loadDatabaseCatalog();
  return { ...getDemoDataset(), demo: true };
}

interface AnalysisContext {
  data: CatalogData;
  sellerMap: Map<string, Seller>;
  reviewsBySeller: Map<string, SellerReview[]>;
  sellerAnalysisCache: Map<string, SellerAnalysis>;
  now: Date;
}

function createSellerStubFor(
  sellerId: string,
  city: string,
  now: Date,
  activeListings = 1,
): Seller {
  return {
    id: sellerId,
    name: "Продавец",
    city,
    rating: 0,
    reviewsCount: 0,
    joinedAt: now.toISOString(),
    activeListings,
    closedDeals: 0,
    isVerified: false,
    isBusiness: false,
    reviewBreakdown: { positive: 0, neutral: 0, negative: 0 },
    ratingHistory: [],
  };
}

function createSellerStub(listing: Listing, now: Date, activeListings = 1): Seller {
  return createSellerStubFor(listing.sellerId, listing.city, now, activeListings);
}

function ensureSellers(data: CatalogData, now: Date): CatalogData {
  if (data.listings.every((listing) => data.sellers.some((seller) => seller.id === listing.sellerId))) {
    return data;
  }
  const sellers = [...data.sellers];
  const known = new Set(sellers.map((seller) => seller.id));
  for (const listing of data.listings) {
    if (known.has(listing.sellerId)) continue;
    known.add(listing.sellerId);
    sellers.push(
      createSellerStub(
        listing,
        now,
        data.listings.filter((item) => item.sellerId === listing.sellerId).length,
      ),
    );
  }
  return { ...data, sellers };
}

function sellerAnalysisFor(context: AnalysisContext, sellerId: string): SellerAnalysis {
  const cached = context.sellerAnalysisCache.get(sellerId);
  if (cached) return cached;
  const seller = context.sellerMap.get(sellerId);
  if (!seller) throw new Error(`Продавец ${sellerId} не найден в каталоге`);
  const analysis = analyzeSeller(seller, context.reviewsBySeller.get(sellerId) ?? [], { now: context.now });
  context.sellerAnalysisCache.set(sellerId, analysis);
  return analysis;
}

function analyzeForContext(
  context: AnalysisContext,
  listing: Listing,
  parsed: ParsedQuery,
  useComparableFallback: boolean,
): ListingWithAnalysis | null {
  const seller = context.sellerMap.get(listing.sellerId);
  if (!seller) return null;
  const sellerAnalysis = sellerAnalysisFor(context, seller.id);
  const analysis = analyzeListing({
    listing,
    seller,
    sellerAnalysis,
    parsed,
    allListings: context.data.listings,
    now: context.now,
    comparablePrices: useComparableFallback ? comparablePricesFor(listing, context.data.listings) : undefined,
  });
  return { listing, seller, analysis, sellerAnalysis };
}

function createContext(data: CatalogData, now: Date): AnalysisContext {
  const reviewsBySeller = new Map<string, SellerReview[]>();
  for (const review of data.reviews) {
    const list = reviewsBySeller.get(review.sellerId) ?? [];
    list.push(review);
    reviewsBySeller.set(review.sellerId, list);
  }
  return {
    data,
    sellerMap: new Map(data.sellers.map((seller) => [seller.id, seller])),
    reviewsBySeller,
    sellerAnalysisCache: new Map(),
    now,
  };
}

function providerFilters(normalized: NormalizedSearch, page: number): SearchFilters {
  return {
    q: normalized.q,
    minPrice: normalized.minPrice,
    maxPrice: normalized.maxPrice,
    city: normalized.city,
    radiusKm: normalized.radiusKm,
    condition: normalized.condition,
    category: normalized.category,
    delivery: normalized.delivery,
    minSellerRating: normalized.minSellerRating,
    publishedWithinDays: normalized.publishedWithinDays,
    sort: normalized.sort,
    page,
  };
}

function providerForRequest(options: CatalogOptions): ListingProvider | null {
  if (options.provider) return options.provider;
  if (isAvitoProviderEnabled()) return getListingProvider();
  return null;
}

async function loadProviderCatalogData(
  normalized: NormalizedSearch,
  options: CatalogOptions,
  provider: ListingProvider,
  now: Date,
): Promise<CatalogData> {
  if (!provider.isConfigured()) {
    throw new ProviderNotConfiguredError(
      "Провайдер объявлений не настроен. Задайте официальные параметры Avito или используйте demo-режим.",
    );
  }

  const maxPages = getProviderMaxPages();
  const seenIds = new Set<string>();
  const collected: Listing[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const pageListings = await provider.searchListings(providerFilters(normalized, page), {
      bypassCache: options.bypassProviderCache,
    });
    if (pageListings.length === 0) break;

    let added = 0;
    for (const listing of pageListings) {
      const key = listing.externalId ?? listing.id;
      if (seenIds.has(key)) continue;
      seenIds.add(key);
      collected.push(listing);
      added += 1;
    }
    if (added === 0) break;
  }

  const listings = await enrichProviderMarketPrices(collected);
  const sellers: Seller[] = [];
  const reviews: SellerReview[] = [];
  const sellerIds = [...new Set(listings.map((listing) => listing.sellerId))];

  for (const sellerId of sellerIds) {
    let seller: Seller | null = null;
    try {
      seller = await provider.getSeller(sellerId);
    } catch {
      seller = null;
    }

    let sellerReviews: SellerReview[] = [];
    try {
      sellerReviews = await provider.getSellerReviews(sellerId);
    } catch {
      sellerReviews = [];
    }

    const sellerListings = listings.filter((listing) => listing.sellerId === sellerId);
    sellers.push(
      seller ??
        createSellerStubFor(
          sellerId,
          sellerListings[0]?.city ?? "Москва",
          now,
          sellerListings.length,
        ),
    );
    reviews.push(...sellerReviews);
  }

  const data: CatalogData = { listings, sellers, reviews, demo: false };
  rememberProviderData(data);
  return data;
}

function filterAndAnalyze(
  data: CatalogData,
  normalized: NormalizedSearch,
  parsed: ParsedQuery,
  now: Date,
  useComparableFallback: boolean,
): ListingWithAnalysis[] {
  const context = createContext(data, now);
  const filtered: ListingWithAnalysis[] = [];

  for (const listing of data.listings) {
    if (normalized.minPrice !== undefined && listing.price < normalized.minPrice) continue;
    if (normalized.maxPrice !== undefined && listing.price > normalized.maxPrice) continue;
    if (!matchesCityRadius(listing, normalized.city, normalized.radiusKm)) continue;
    if (normalized.condition && listing.condition !== normalized.condition) continue;
    if (normalized.category && listing.category !== normalized.category) continue;
    if (!matchesDelivery(normalized.delivery, listing.delivery)) continue;

    const seller = context.sellerMap.get(listing.sellerId);
    if (!seller) continue;
    if (normalized.minSellerRating !== undefined && seller.rating < normalized.minSellerRating) continue;

    if (normalized.publishedWithinDays !== undefined) {
      const publishedMs = new Date(listing.publishedAt).getTime();
      if (!Number.isFinite(publishedMs)) continue;
      if (context.now.getTime() - publishedMs > normalized.publishedWithinDays * DAY_MS) continue;
    }

    const relevance = evaluateRelevance(listing, parsed);
    if (!passesRelevanceFilter(relevance, parsed)) continue;

    const item = analyzeForContext(context, listing, parsed, useComparableFallback);
    if (item) filtered.push(item);
  }

  return filtered;
}

/** Собирает все совпадения с анализом без пагинации: для search, refresh и baseline. */
export async function collectMatchingListings(
  filters: SearchFilters,
  options: CatalogOptions = {},
): Promise<CollectedMatchingListings> {
  const startedAt = Date.now();
  const { normalized, parsed } = normalizeSearch(filters);
  const now = options.now ?? new Date();
  const provider = providerForRequest(options);
  const data = provider
    ? await loadProviderCatalogData(normalized, options, provider, now)
    : await loadCatalogData();
  const prepared = ensureSellers(data, now);
  const items = sortAnalyses(
    filterAndAnalyze(prepared, normalized, parsed, now, !provider),
    normalized.sort,
  );
  return { data: prepared, normalized, parsed, items, startedAt };
}

/** Поиск по каталогу: NL-запрос + URL-фильтры, анализ, сортировка, фасеты и пагинация. */
export async function searchListings(
  filters: SearchFilters,
  options: CatalogOptions = {},
): Promise<SearchResult> {
  const collected = await collectMatchingListings(filters, options);
  const { normalized, parsed, items: sorted, data } = collected;
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(normalized.page, totalPages);
  const start = (page - 1) * PER_PAGE;
  const items = sorted.slice(start, start + PER_PAGE);

  return {
    query: { ...normalized, page },
    parsed,
    items,
    total,
    page,
    perPage: PER_PAGE,
    totalPages,
    summary: buildSummary(sorted),
    facets: buildFacets(sorted),
    demo: data.demo,
    tookMs: Math.max(0, Date.now() - collected.startedAt),
  };
}

export async function getListingDetail(id: string, q?: string): Promise<ListingWithAnalysis | null> {
  const now = new Date();
  const providerMode = isAvitoProviderEnabled();
  const data = providerMode ? getProviderRegistryData() : await loadCatalogData();
  const listing = data.listings.find((item) => item.id === id || item.externalId === id);
  if (!listing) return null;
  const prepared = ensureSellers(data, now);
  return analyzeForContext(createContext(prepared, now), listing, parseQuery(q ?? ""), !providerMode);
}

export async function getSellerProfile(id: string): Promise<SellerProfile | null> {
  const now = new Date();

  if (isAvitoProviderEnabled()) {
    const provider = getListingProvider();
    const registry = getProviderRegistryData();
    let seller: Seller | null = null;
    try {
      seller = await provider.getSeller(id);
    } catch {
      seller = null;
    }
    if (!seller) {
      seller = registry.sellers.find((item) => item.id === id) ?? null;
    }

    let reviews: SellerReview[] = [];
    try {
      reviews = await provider.getSellerReviews(id);
    } catch {
      reviews = registry.reviews.filter((review) => review.sellerId === id);
    }
    if (reviews.length === 0) {
      reviews = registry.reviews.filter((review) => review.sellerId === id);
    }

    const sellerListings = registry.listings.filter((listing) => listing.sellerId === id);
    if (!seller && sellerListings.length === 0) return null;
    const profileSeller: Seller = seller ?? createSellerStub(sellerListings[0], now, sellerListings.length);

    const data = ensureSellers(
      {
        listings: registry.listings,
        sellers: [profileSeller],
        reviews,
        demo: false,
      },
      now,
    );
    const context = createContext(data, now);
    const sellerAnalysis = sellerAnalysisFor(context, profileSeller.id);
    const parsed = parseQuery("");
    const listings = sellerListings
      .slice()
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .map((listing) => {
        const analysis: ListingAnalysis = analyzeListing({
          listing,
          seller: profileSeller,
          sellerAnalysis,
          parsed,
          allListings: registry.listings,
          now,
        });
        return { listing, seller: profileSeller, analysis, sellerAnalysis };
      });

    return { seller: profileSeller, analysis: sellerAnalysis, listings, reviews, demo: false };
  }

  const data = await loadCatalogData();
  const seller = data.sellers.find((item) => item.id === id);
  if (!seller) return null;
  const context = createContext(data, now);
  const parsed = parseQuery("");
  const sellerAnalysis = sellerAnalysisFor(context, seller.id);
  const reviews = (context.reviewsBySeller.get(seller.id) ?? [])
    .slice()
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const listings = data.listings
    .filter((listing) => listing.sellerId === seller.id)
    .slice()
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .map((listing) => {
      const analysis: ListingAnalysis = analyzeListing({
        listing,
        seller,
        sellerAnalysis,
        parsed,
        allListings: data.listings,
        now: context.now,
        comparablePrices: comparablePricesFor(listing, data.listings),
      });
      return { listing, seller, analysis, sellerAnalysis };
    });

  return { seller, analysis: sellerAnalysis, listings, reviews, demo: data.demo };
}

export async function getFeaturedListing(): Promise<ListingWithAnalysis | null> {
  if (isAvitoProviderEnabled()) {
    try {
      const collected = await collectMatchingListings({ q: "" });
      if (collected.items.length === 0) return null;
      return [...collected.items].sort((a, b) => b.analysis.overallScore - a.analysis.overallScore)[0] ?? null;
    } catch {
      return null;
    }
  }

  const data = await loadCatalogData();
  const preferredIds = ["lst-iphone13-clean", "lst-ps5-slim", "lst-macbook-air-m2"];
  const listing =
    preferredIds.map((id) => data.listings.find((item) => item.id === id)).find(Boolean) ?? data.listings[0];
  if (!listing) return null;
  const now = new Date();
  return analyzeForContext(createContext(data, now), listing, parseQuery(""), true);
}

export async function getCatalogMeta(): Promise<{
  listings: number;
  sellers: number;
  reviews: number;
  cities: number;
  demo: boolean;
}> {
  if (isAvitoProviderEnabled()) {
    let registry = getProviderRegistryData();

    // До первого поиска registry пуст. Пробуем один раз прогреть его через провайдер,
    // чтобы главная не показывала нули. Ошибка провайдера не ломает страницу.
    if (registry.listings.length === 0) {
      try {
        const provider = getListingProvider();
        if (provider.isConfigured()) {
          await collectMatchingListings({ q: "" });
          registry = getProviderRegistryData();
        }
      } catch {
        // provider недоступен — оставляем пустую статистику/нули
      }
    }

    return {
      listings: registry.listings.length,
      sellers: new Set(registry.listings.map((listing) => listing.sellerId)).size,
      reviews: registry.reviews.length,
      cities: new Set(registry.listings.map((listing) => listing.city)).size,
      demo: false,
    };
  }

  const data = await loadCatalogData();
  return {
    listings: data.listings.length,
    sellers: data.sellers.length,
    reviews: data.reviews.length,
    cities: new Set(data.listings.map((listing) => listing.city)).size,
    demo: data.demo,
  };
}

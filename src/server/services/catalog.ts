import { CATEGORIES, CITY_OPTIONS, CONDITIONS } from "../../lib/constants";
import type {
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
  ListingWithAnalysis,
  ListingAnalysis,
} from "../../lib/types";
import { getDataMode } from "../config";
import type { CatalogData } from "../data/types";
import { loadDatabaseCatalog } from "../data/load";
import { getDemoDataset } from "../demo/data";
import { calculateMedian } from "../analysis/price";
import { parseQuery } from "../analysis/query-parser";
import { evaluateRelevance, passesRelevanceFilter } from "../analysis/relevance";
import { analyzeSeller } from "../analysis/seller-trust";
import { analyzeListing } from "../analysis/listing-score";
import { stemTokenize } from "../analysis/text";

const PER_PAGE = 12;
const DAY_MS = 86_400_000;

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
  listing: CatalogData["listings"][number],
  city: string | undefined,
  radiusKm: number | undefined,
): boolean {
  if (!city) return true;
  if (radiusKm && radiusKm > 0) {
    const center = cityCenter(city);
    if (!center) return listing.city === city;
    if (!listing.coordinates) return false;
    return haversineDistanceKm(center, listing.coordinates) <= radiusKm;
  }
  return listing.city === city;
}

function comparablePricesFor(listing: CatalogData["listings"][number], allListings: CatalogData["listings"]): number[] {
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
    // Доля уникальных продавцов с низким риском накрутки, а не доля объявлений.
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
  listing: CatalogData["listings"][number],
  parsed: ParsedQuery,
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
    comparablePrices: comparablePricesFor(listing, context.data.listings),
  });
  return { listing, seller, analysis, sellerAnalysis };
}

function createContext(data: CatalogData): AnalysisContext {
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
    now: new Date(),
  };
}

/** Поиск по каталогу: NL-запрос + URL-фильтры, анализ, сортировка, фасеты и пагинация. */
export async function searchListings(filters: SearchFilters): Promise<SearchResult> {
  const startedAt = Date.now();
  const data = await loadCatalogData();
  const context = createContext(data);
  const { normalized, parsed } = normalizeSearch(filters);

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

    const item = analyzeForContext(context, listing, parsed);
    if (item) filtered.push(item);
  }

  const sorted = sortAnalyses(filtered, normalized.sort);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(normalized.page, totalPages);
  const start = (page - 1) * PER_PAGE;
  const items = sorted.slice(start, start + PER_PAGE);

  const result: SearchResult = {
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
    tookMs: Math.max(0, Date.now() - startedAt),
  };
  return result;
}

export async function getListingDetail(id: string, q?: string): Promise<ListingWithAnalysis | null> {
  const data = await loadCatalogData();
  const listing = data.listings.find((item) => item.id === id);
  if (!listing) return null;
  const context = createContext(data);
  return analyzeForContext(context, listing, parseQuery(q ?? ""));
}

export async function getSellerProfile(id: string): Promise<SellerProfile | null> {
  const data = await loadCatalogData();
  const seller = data.sellers.find((item) => item.id === id);
  if (!seller) return null;
  const context = createContext(data);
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
  const data = await loadCatalogData();
  const preferredIds = ["lst-iphone13-clean", "lst-ps5-slim", "lst-macbook-air-m2"];
  const listing =
    preferredIds.map((id) => data.listings.find((item) => item.id === id)).find(Boolean) ?? data.listings[0];
  if (!listing) return null;
  const context = createContext(data);
  return analyzeForContext(context, listing, parseQuery(""));
}

export async function getCatalogMeta(): Promise<{
  listings: number;
  sellers: number;
  reviews: number;
  cities: number;
  demo: boolean;
}> {
  const data = await loadCatalogData();
  return {
    listings: data.listings.length,
    sellers: data.sellers.length,
    reviews: data.reviews.length,
    cities: new Set(data.listings.map((listing) => listing.city)).size,
    demo: data.demo,
  };
}

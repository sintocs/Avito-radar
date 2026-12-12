import { createHash } from "node:crypto";
import type { Listing, SearchFilters, Seller, SellerReview } from "../../lib/types";
import { jsonCache } from "../cache/json-cache";
import { getProviderCacheTtlSeconds } from "../config";
import type { ListingProvider, ProviderSearchOptions } from "./types";

const SELLER_CACHE_TTL_SECONDS = 300;

function stableHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function searchCacheKey(provider: ListingProvider, filters: SearchFilters): string {
  const payload = {
    provider: provider.name,
    q: filters.q,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    city: filters.city,
    radiusKm: filters.radiusKm,
    condition: filters.condition,
    category: filters.category,
    delivery: filters.delivery,
    minSellerRating: filters.minSellerRating,
    publishedWithinDays: filters.publishedWithinDays,
    sort: filters.sort ?? "relevance",
    page: filters.page ?? 1,
  };
  return `provider:search:${provider.name}:${stableHash(payload)}`;
}

/**
 * Кэширующий декоратор провайдера. Ошибки кэша не ломают поиск:
 * JsonCache сам уходит в память при недоступном Redis.
 */
export class CachedListingProvider implements ListingProvider {
  readonly name: "demo" | "avito";
  readonly demo: boolean;

  constructor(
    private readonly provider: ListingProvider,
    private readonly ttlSeconds: number = getProviderCacheTtlSeconds(),
  ) {
    this.name = provider.name;
    this.demo = provider.demo;
  }

  isConfigured(): boolean {
    return this.provider.isConfigured();
  }

  async searchListings(filters: SearchFilters, options: ProviderSearchOptions = {}): Promise<Listing[]> {
    const key = searchCacheKey(this.provider, filters);
    if (!options.bypassCache) {
      try {
        const cached = await jsonCache.get<Listing[]>(key);
        if (Array.isArray(cached)) return cached;
      } catch {
        // кэш не должен ломать поиск
      }
    }

    const listings = await this.provider.searchListings(filters, options);
    try {
      await jsonCache.set(key, listings, this.ttlSeconds);
    } catch {
      // игнорируем ошибку записи кэша
    }
    return listings;
  }

  async getSeller(id: string): Promise<Seller | null> {
    const key = `provider:seller:${this.provider.name}:${id}`;
    try {
      const cached = await jsonCache.get<Seller>(key);
      if (cached) return cached;
    } catch {
      // ignore cache
    }
    const seller = await this.provider.getSeller(id);
    if (seller) {
      try {
        await jsonCache.set(key, seller, Math.min(this.ttlSeconds, SELLER_CACHE_TTL_SECONDS));
      } catch {
        // ignore cache
      }
    }
    return seller;
  }

  async getSellerReviews(sellerId: string): Promise<SellerReview[]> {
    const key = `provider:reviews:${this.provider.name}:${sellerId}`;
    try {
      const cached = await jsonCache.get<SellerReview[]>(key);
      if (Array.isArray(cached)) return cached;
    } catch {
      // ignore cache
    }
    const reviews = await this.provider.getSellerReviews(sellerId);
    try {
      await jsonCache.set(key, reviews, Math.min(this.ttlSeconds, SELLER_CACHE_TTL_SECONDS));
    } catch {
      // ignore cache
    }
    return reviews;
  }
}

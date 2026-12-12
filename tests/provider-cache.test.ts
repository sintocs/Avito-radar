import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Listing, SearchFilters, Seller, SellerReview } from "../src/lib/types";
import { resetJsonCacheForTests } from "../src/server/cache/json-cache";
import { setRedisClientForTests, type RedisCommands } from "../src/server/redis/client";
import { CachedListingProvider } from "../src/server/providers/cached";
import type { ListingProvider, ProviderSearchOptions } from "../src/server/providers/types";
import { enrichProviderMarketPrices } from "../src/server/services/provider-market";

class FakeRedis implements RedisCommands {
  readonly values = new Map<string, string>();

  async eval(): Promise<unknown> {
    return 0;
  }

  async hset(): Promise<number> {
    return 0;
  }

  async hgetall(): Promise<Record<string, string>> {
    return {};
  }

  async pexpire(): Promise<number> {
    return 0;
  }

  async del(...keys: string[]): Promise<number> {
    let count = 0;
    for (const key of keys) if (this.values.delete(key)) count += 1;
    return count;
  }

  async set(key: string, value: string, _mode: "EX", _ttlSeconds: number): Promise<unknown> {
    this.values.set(key, value);
    return "OK";
  }

  async get(key: string): Promise<string | null> {
    return this.values.get(key) ?? null;
  }
}

function listing(id: string, title: string, price: number): Listing {
  return {
    id,
    externalId: id,
    title,
    description: "Описание объявления с характеристиками и комплектацией.",
    price,
    city: "Москва",
    publishedAt: "2026-03-30T10:00:00.000Z",
    condition: "good",
    category: "smartphones",
    delivery: "both",
    images: [],
    url: `https://example.test/${id}`,
    sellerId: "s1",
    characteristics: [],
    source: "avito",
  };
}

class CountingProvider implements ListingProvider {
  readonly name = "avito" as const;
  readonly demo = false;
  searchCalls = 0;
  sellerCalls = 0;
  reviewCalls = 0;

  isConfigured(): boolean {
    return true;
  }

  async searchListings(_filters: SearchFilters, _options?: ProviderSearchOptions): Promise<Listing[]> {
    this.searchCalls += 1;
    return [listing(`l${this.searchCalls}`, `iPhone 13 ${this.searchCalls}`, 45_000)];
  }

  async getSeller(id: string): Promise<Seller | null> {
    this.sellerCalls += 1;
    return {
      id,
      name: "Продавец",
      city: "Москва",
      rating: 4.5,
      reviewsCount: 1,
      joinedAt: "2025-01-01T00:00:00.000Z",
      activeListings: 1,
      closedDeals: 1,
      ratingHistory: [],
    };
  }

  async getSellerReviews(sellerId: string): Promise<SellerReview[]> {
    this.reviewCalls += 1;
    return [
      {
        id: `${sellerId}-r1`,
        sellerId,
        authorName: "Автор",
        rating: 5,
        text: "Хороший продавец.",
        publishedAt: "2026-01-01T00:00:00.000Z",
      },
    ];
  }
}

beforeEach(() => {
  resetJsonCacheForTests();
  setRedisClientForTests(new FakeRedis());
});

afterEach(() => {
  resetJsonCacheForTests();
  setRedisClientForTests(null);
});

describe("CachedListingProvider", () => {
  it("кэширует search/getSeller/reviews и уважает bypassCache", async () => {
    const provider = new CountingProvider();
    const cached = new CachedListingProvider(provider, 60);

    const first = await cached.searchListings({ q: "iPhone 13" });
    const second = await cached.searchListings({ q: "iPhone 13" });
    expect(provider.searchCalls).toBe(1);
    expect(first).toEqual(second);

    const bypass = await cached.searchListings({ q: "iPhone 13" }, { bypassCache: true });
    expect(provider.searchCalls).toBe(2);
    expect(bypass).not.toEqual(second);

    await cached.getSeller("s1");
    await cached.getSeller("s1");
    expect(provider.sellerCalls).toBe(1);

    await cached.getSellerReviews("s1");
    await cached.getSellerReviews("s1");
    expect(provider.reviewCalls).toBe(1);
  });

  it("при ошибке Redis кэш уходит в память и второй вызов не дергает provider", async () => {
    const failingRedis = new FakeRedis();
    vi.spyOn(failingRedis, "get").mockRejectedValue(new Error("down"));
    vi.spyOn(failingRedis, "set").mockRejectedValue(new Error("down"));
    setRedisClientForTests(failingRedis);
    resetJsonCacheForTests();

    const provider = new CountingProvider();
    const cached = new CachedListingProvider(provider, 60);
    await cached.searchListings({ q: "iPhone 13" }, { bypassCache: true });

    const second = await cached.searchListings({ q: "iPhone 13" });
    expect(second).toHaveLength(1);
    expect(provider.searchCalls).toBe(1);
  });
});

describe("marketPrice провайдера", () => {
  it("считает медиану похожих и кэширует бенчмарк", async () => {
    const initial = [
      listing("a", "iPhone 13 128 ГБ", 40_000),
      listing("b", "iPhone 13 128 ГБ", 44_000),
      listing("c", "iPhone 13 128 ГБ", 48_000),
      listing("d", "iPhone 13 128 ГБ", 50_000),
    ];

    const enriched = await enrichProviderMarketPrices(initial);
    expect(enriched.every((item) => item.marketPrice === 48_000)).toBe(true);

    const changed = [
      listing("a", "iPhone 13 128 ГБ", 90_000),
      listing("b", "iPhone 13 128 ГБ", 91_000),
      listing("c", "iPhone 13 128 ГБ", 92_000),
      listing("d", "iPhone 13 128 ГБ", 93_000),
    ];
    const second = await enrichProviderMarketPrices(changed);
    expect(second.every((item) => item.marketPrice === 48_000)).toBe(true);
  });

  it("не затирает marketPrice, пришедший от провайдера", async () => {
    const withMarket = { ...listing("a", "iPhone 13 128 ГБ", 40_000), marketPrice: 55_000 };
    const enriched = await enrichProviderMarketPrices([withMarket]);
    expect(enriched[0].marketPrice).toBe(55_000);
  });
});

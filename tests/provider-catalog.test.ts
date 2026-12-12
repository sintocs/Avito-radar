import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Listing, SearchFilters, Seller, SellerReview } from "../src/lib/types";
import {
  collectMatchingListings,
  getCatalogMeta,
  getListingDetail,
  getSellerProfile,
  searchListings,
} from "../src/server/services/catalog";
import { clearProviderRegistryForTests } from "../src/server/services/provider-registry";
import { resetJsonCacheForTests } from "../src/server/cache/json-cache";
import { setRedisClientForTests } from "../src/server/redis/client";
import type { ListingProvider, ProviderSearchOptions } from "../src/server/providers/types";

const NOW = new Date("2026-04-01T10:00:00.000Z");

function listing(
  id: string,
  title: string,
  sellerId: string,
  price: number,
  city = "Москва",
): Listing {
  return {
    id,
    externalId: id,
    title,
    description:
      "iPhone 13 в хорошем состоянии, память 128 ГБ, аккумулятор 90%, комплект полный, проверка при встрече.",
    price,
    city,
    coordinates: { lat: 55.75, lng: 37.61 },
    publishedAt: new Date(NOW.getTime() - 2 * 86_400_000).toISOString(),
    condition: "good",
    category: "smartphones",
    delivery: "both",
    images: ["/demo/iphone-13.svg"],
    imageLabels: ["iphone", "smartphone"],
    url: `https://example.test/${id}`,
    sellerId,
    characteristics: [
      { label: "Память", value: "128 ГБ" },
      { label: "Состояние", value: "Хорошее" },
      { label: "Аккумулятор", value: "90%" },
      { label: "Комплектация", value: "Полный комплект" },
    ],
    source: "avito",
  };
}

function seller(id: string, city = "Москва"): Seller {
  return {
    id,
    name: `Продавец ${id}`,
    city,
    rating: 4.8,
    reviewsCount: 10,
    joinedAt: "2024-01-01T00:00:00.000Z",
    activeListings: 2,
    closedDeals: 5,
    isVerified: true,
    isBusiness: false,
    reviewBreakdown: { positive: 9, neutral: 1, negative: 0 },
    ratingHistory: [],
  };
}

function review(sellerId: string): SellerReview {
  return {
    id: `${sellerId}-review-1`,
    sellerId,
    authorName: "Анна К.",
    rating: 5,
    text: "Всё прошло хорошо, товар соответствует описанию.",
    publishedAt: "2026-03-01T10:00:00.000Z",
  };
}

class FakeProvider implements ListingProvider {
  readonly name = "avito" as const;
  readonly demo = false;
  readonly requestedPages: number[] = [];

  constructor(private readonly pages: Listing[][]) {}

  isConfigured(): boolean {
    return true;
  }

  async searchListings(filters: SearchFilters, _options?: ProviderSearchOptions): Promise<Listing[]> {
    const page = filters.page ?? 1;
    this.requestedPages.push(page);
    return this.pages[page - 1] ?? [];
  }

  async getSeller(id: string): Promise<Seller | null> {
    if (id === "s2") throw new Error("seller endpoint failed");
    return seller(id);
  }

  async getSellerReviews(sellerId: string): Promise<SellerReview[]> {
    if (sellerId === "s2") throw new Error("reviews endpoint failed");
    return [review(sellerId)];
  }
}

beforeEach(() => {
  clearProviderRegistryForTests();
  resetJsonCacheForTests();
  setRedisClientForTests(null);
  vi.stubEnv("USE_AVITO_PROVIDER", "false");
});

afterEach(() => {
  clearProviderRegistryForTests();
  resetJsonCacheForTests();
  setRedisClientForTests(null);
  vi.unstubAllEnvs();
});

describe("catalog: provider-путь", () => {
  it("собирает страницы, дедуплицирует, фильтрует и делает stub продавца", async () => {
    const provider = new FakeProvider([
      [listing("l1", "iPhone 13 128 ГБ", "s1", 45_000), listing("l2", "iPhone 13 256 ГБ", "s1", 49_000)],
      [listing("l2", "iPhone 13 256 ГБ (дубль)", "s1", 49_000), listing("l3", "iPhone 13 128 ГБ", "s2", 47_000, "Химки")],
      [],
    ]);

    const result = await searchListings({ q: "iPhone 13" }, { provider, now: NOW });

    expect(result.demo).toBe(false);
    expect(result.total).toBe(3);
    expect(result.items.map((item) => item.listing.id).sort()).toEqual(["l1", "l2", "l3"]);
    expect(provider.requestedPages).toEqual([1, 2, 3]);

    const stubItem = result.items.find((item) => item.listing.id === "l3");
    expect(stubItem).toBeDefined();
    expect(stubItem?.seller.rating).toBe(0);
    expect(stubItem?.seller.reviewsCount).toBe(0);
    expect(stubItem?.seller.city).toBe("Химки");
    expect(stubItem?.sellerAnalysis.fraud.stats.total).toBe(0);
    expect(result.facets.cities).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ value: "Москва", count: 2 }),
        expect.objectContaining({ value: "Химки", count: 1 }),
      ]),
    );
  });

  it("collectMatchingListings возвращает все совпадения без пагинации", async () => {
    const provider = new FakeProvider([
      [listing("l1", "iPhone 13 128 ГБ", "s1", 45_000), listing("l2", "iPhone 13 256 ГБ", "s1", 49_000)],
      [listing("l3", "iPhone 13 128 ГБ", "s2", 47_000, "Химки")],
      [],
    ]);

    const collected = await collectMatchingListings({ q: "iPhone 13" }, { provider, now: NOW });
    expect(collected.items).toHaveLength(3);
    expect(collected.data.demo).toBe(false);
    expect(collected.data.listings).toHaveLength(3);
    expect(collected.data.sellers).toHaveLength(2);
  });

  it("getListingDetail работает из registry, meta и seller profile не подмешивают demo", async () => {
    const provider = new FakeProvider([
      [listing("l1", "iPhone 13 128 ГБ", "s1", 45_000), listing("l2", "iPhone 13 256 ГБ", "s1", 49_000)],
      [listing("l3", "iPhone 13 128 ГБ", "s2", 47_000, "Химки")],
      [],
    ]);
    await searchListings({ q: "iPhone 13" }, { provider, now: NOW });
    vi.stubEnv("USE_AVITO_PROVIDER", "true");

    const detail = await getListingDetail("l3");
    expect(detail).not.toBeNull();
    expect(detail?.listing.id).toBe("l3");
    expect(detail?.seller.rating).toBe(0);

    const profile = await getSellerProfile("s1");
    expect(profile).not.toBeNull();
    expect(profile?.demo).toBe(false);
    expect(profile?.reviews).toHaveLength(1);
    expect(profile?.listings.map((item) => item.listing.id).sort()).toEqual(["l1", "l2"]);

    const meta = await getCatalogMeta();
    expect(meta.demo).toBe(false);
    expect(meta.listings).toBe(3);
    expect(meta.sellers).toBe(2);
    expect(meta.reviews).toBe(1);
    expect(meta.cities).toBe(2);
  });

  it("не подмешивает demo, если provider не найден в registry", async () => {
    vi.stubEnv("USE_AVITO_PROVIDER", "true");
    expect(await getListingDetail("lst-iphone13-clean")).toBeNull();
    expect(await getSellerProfile("seller-dmitry")).toBeNull();
  });
});

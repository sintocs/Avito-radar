import { describe, expect, it } from "vitest";
import {
  getCatalogMeta,
  getFeaturedListing,
  getListingDetail,
  getSellerProfile,
  searchListings,
} from "../src/server/services/catalog";

const DAY_MS = 86_400_000;

describe("catalog: поиск и демо-каталог", () => {
  it("«iPhone 13 до 45 000 рублей» даёт осмысленную выдачу", async () => {
    const result = await searchListings({ q: "iPhone 13 до 45 000 рублей" });
    expect(result.demo).toBe(true);
    expect(result.query.maxPrice).toBe(45_000);
    expect(result.total).toBe(5);
    expect(result.items.map((item) => item.listing.id)).toEqual(
      expect.arrayContaining(["lst-iphone13-clean", "lst-iphone13-suspect"]),
    );
    for (const item of result.items) {
      expect(item.listing.title).toContain("iPhone 13");
      expect(item.listing.price).toBeLessThanOrEqual(45_000);
    }
    const suspicious = result.items.find((item) => item.listing.id === "lst-iphone13-suspect");
    expect(suspicious?.analysis.warnings.map((warning) => warning.code)).toEqual(
      expect.arrayContaining(["price_too_low", "suspicious_phrases", "duplicate_description", "no_photos"]),
    );
    const clean = result.items.find((item) => item.listing.id === "lst-iphone13-clean");
    expect(clean!.analysis.overallScore).toBeGreaterThan(suspicious!.analysis.overallScore);
  });

  it("карточка с q сохраняет балл поисковой выдачи", async () => {
    const result = await searchListings({ q: "iPhone 13 до 45 000 рублей" });
    for (const item of result.items) {
      const detail = await getListingDetail(item.listing.id, "iPhone 13 до 45 000 рублей");
      expect(detail).not.toBeNull();
      expect(detail!.analysis.overallScore).toBe(item.analysis.overallScore);
      expect(detail!.analysis.relevance.score).toBe(item.analysis.relevance.score);
    }

    const cleanFromSearch = result.items.find((item) => item.listing.id === "lst-iphone13-clean");
    const withoutQuery = await getListingDetail("lst-iphone13-clean");
    expect(withoutQuery!.analysis.relevance.score).toBe(70);
    expect(withoutQuery!.analysis.overallScore).toBeLessThan(cleanFromSearch!.analysis.overallScore);
  });

  it("alpha-модификаторы моделей обязательны и не ломают легитимные запросы", async () => {
    const pro = await searchListings({ q: "iPhone 13 Pro" });
    expect(pro.total).toBe(1);
    expect(pro.items[0].listing.id).toBe("lst-iphone13-pro-dmitry");
    expect(pro.items[0].listing.title).toContain("Pro");

    const budget = await searchListings({ q: "iPhone 13 до 45 000" });
    expect(budget.total).toBe(5);
    expect(budget.items.some((item) => item.listing.id === "lst-iphone13-pro-dmitry")).toBe(false);

    const macbook = await searchListings({ q: "MacBook Air M2" });
    expect(macbook.total).toBe(1);
    expect(macbook.items[0].listing.id).toBe("lst-macbook-air-m2");

    const ps5 = await searchListings({ q: "PlayStation 5 Slim" });
    expect(ps5.total).toBe(1);
    expect(ps5.items[0].listing.id).toBe("lst-ps5-slim");

    const macbookPro = await searchListings({ q: "MacBook Pro 14" });
    expect(macbookPro.total).toBe(1);
    expect(macbookPro.items[0].listing.id).toBe("lst-macbook-pro-14");

    const switchOled = await searchListings({ q: "Nintendo Switch OLED" });
    expect(switchOled.total).toBe(1);
    expect(switchOled.items[0].listing.id).toBe("lst-switch-oled");

    const dyson = await searchListings({ q: "Dyson V15 Detect" });
    expect(dyson.total).toBe(1);
    expect(dyson.items[0].listing.id).toBe("lst-dyson-v15");

    const airpods = await searchListings({ q: "AirPods Max" });
    expect(airpods.total).toBe(1);
    expect(airpods.items[0].listing.id).toBe("lst-airpods-max");
  });

  it("lowRiskShare считает уникальных продавцов, а не объявления", async () => {
    const smartphones = await searchListings({ q: "", category: "smartphones" });
    expect(smartphones.total).toBe(9);
    const sellers = new Set(smartphones.items.map((item) => item.seller.id));
    expect(sellers.size).toBe(6);
    // 4 низкорисковых продавца из 6 уникальных; по объявлениям было бы 7/9.
    expect(smartphones.summary.lowRiskShare).toBe(67);
  });

  it("сводка и фасеты считаются по всей выдаче", async () => {
    const result = await searchListings({ q: "iPhone 13 до 45 000" });
    expect(result.summary.total).toBe(5);
    expect(result.summary.medianPrice).toBe(41_000);
    expect(result.summary.minPrice).toBe(27_000);
    expect(result.summary.maxPrice).toBe(44_900);
    expect(result.summary.lowRiskShare).toBe(60);
    expect(result.summary.averageScore).toBe(80);
    expect(result.facets.cities).toContainEqual({ value: "Москва", label: "Москва", count: 3 });
    expect(result.facets.cities).toContainEqual({ value: "Казань", label: "Казань", count: 1 });
    expect(result.facets.cities).toContainEqual({ value: "Санкт-Петербург", label: "Санкт-Петербург", count: 1 });
    expect(result.facets.categories).toContainEqual({ value: "smartphones", label: "Смартфоны", count: 5 });
    expect(result.facets.conditions).toContainEqual({ value: "like_new", label: "Как новое", count: 2 });
    expect(result.parsed.notes.join(" ")).toContain("45");
    expect(result.tookMs).toBeGreaterThanOrEqual(0);
  });

  it("фильтрует по цене, состоянию и доставке", async () => {
    const byPrice = await searchListings({ q: "", minPrice: 20_000, maxPrice: 30_000 });
    expect(byPrice.total).toBeGreaterThan(0);
    for (const item of byPrice.items) {
      expect(item.listing.price).toBeGreaterThanOrEqual(20_000);
      expect(item.listing.price).toBeLessThanOrEqual(30_000);
    }

    const newOnly = await searchListings({ q: "", condition: "new" });
    expect(newOnly.total).toBe(1);
    expect(newOnly.items.every((item) => item.listing.condition === "new")).toBe(true);

    const pickup = await searchListings({ q: "", delivery: "pickup" });
    expect(pickup.total).toBeGreaterThan(0);
    expect(pickup.items.every((item) => item.listing.delivery !== "delivery")).toBe(true);
  });

  it("фильтрует по городу и радиусу через haversine", async () => {
    const moscowOnly = await searchListings({ q: "", city: "Москва", radiusKm: 0 });
    expect(moscowOnly.total).toBe(13);
    expect(moscowOnly.items.every((item) => item.listing.city === "Москва")).toBe(true);

    const aroundMoscow = await searchListings({ q: "", city: "Москва", radiusKm: 50 });
    expect(aroundMoscow.total).toBe(18);
    const cityFacets = aroundMoscow.facets.cities.map((facet) => facet.value);
    expect(cityFacets).toContain("Химки");
    expect(cityFacets).toContain("Балашиха");
    expect(cityFacets).not.toContain("Санкт-Петербург");
    expect(cityFacets).not.toContain("Казань");
  });

  it("фильтрует по рейтингу продавца и дате публикации", async () => {
    const trusted = await searchListings({ q: "", minSellerRating: 4.8 });
    expect(trusted.total).toBeGreaterThan(0);
    expect(trusted.items.every((item) => item.seller.rating >= 4.8)).toBe(true);

    const fresh = await searchListings({ q: "", publishedWithinDays: 1 });
    expect(fresh.total).toBe(2);
    for (const item of fresh.items) {
      expect(Date.now() - new Date(item.listing.publishedAt).getTime()).toBeLessThanOrEqual(DAY_MS);
    }
  });

  it("сортирует по цене, продавцу, новизне и безопасности отзывов", async () => {
    const priceAsc = await searchListings({ q: "", sort: "price_asc" });
    for (let index = 1; index < priceAsc.items.length; index += 1) {
      expect(priceAsc.items[index].listing.price).toBeGreaterThanOrEqual(priceAsc.items[index - 1].listing.price);
    }

    const bySeller = await searchListings({ q: "", sort: "seller" });
    for (let index = 1; index < bySeller.items.length; index += 1) {
      expect(bySeller.items[index].sellerAnalysis.trustScore).toBeLessThanOrEqual(
        bySeller.items[index - 1].sellerAnalysis.trustScore,
      );
    }

    const newest = await searchListings({ q: "", sort: "newest" });
    for (let index = 1; index < newest.items.length; index += 1) {
      expect(new Date(newest.items[index].listing.publishedAt).getTime()).toBeLessThanOrEqual(
        new Date(newest.items[index - 1].listing.publishedAt).getTime(),
      );
    }

    const safe = await searchListings({ q: "", sort: "review_safety" });
    for (let index = 1; index < safe.items.length; index += 1) {
      expect(safe.items[index].sellerAnalysis.fraud.riskScore).toBeGreaterThanOrEqual(
        safe.items[index - 1].sellerAnalysis.fraud.riskScore,
      );
    }
  });

  it("пагинация по 12 объявлений", async () => {
    const first = await searchListings({ q: "", page: 1 });
    expect(first.total).toBe(22);
    expect(first.totalPages).toBe(2);
    expect(first.items).toHaveLength(12);

    const second = await searchListings({ q: "", page: 2 });
    expect(second.items).toHaveLength(10);
    expect(second.items.every((item) => !first.items.some((other) => other.listing.id === item.listing.id))).toBe(true);

    const tooFar = await searchListings({ q: "", page: 99 });
    expect(tooFar.page).toBe(2);
    expect(tooFar.items).toHaveLength(10);
  });

  it("карточка объявления содержит анализ и предупреждения", async () => {
    const detail = await getListingDetail("lst-iphone13-suspect");
    expect(detail).not.toBeNull();
    expect(detail!.listing.id).toBe("lst-iphone13-suspect");
    expect(detail!.analysis.overallScore).toBeLessThan(70);
    expect(detail!.analysis.warnings.length).toBeGreaterThanOrEqual(4);
    expect(detail!.sellerAnalysis.fraud.level).toBe("medium");
    expect(await getListingDetail("missing-id")).toBeNull();
  });

  it("профиль продавца содержит отзывы, объявления и анализ", async () => {
    const profile = await getSellerProfile("seller-oksana");
    expect(profile).not.toBeNull();
    expect(profile!.reviews).toHaveLength(24);
    expect(profile!.analysis.fraud.riskScore).toBeGreaterThanOrEqual(60);
    expect(profile!.listings.length).toBeGreaterThan(0);
    expect(profile!.listings.some((item) => item.listing.id === "lst-ipad-air-5")).toBe(true);
    expect(profile!.demo).toBe(true);
    expect(await getSellerProfile("missing-seller")).toBeNull();
  });

  it("featured и мета-данные каталога доступны", async () => {
    const featured = await getFeaturedListing();
    expect(featured).not.toBeNull();
    expect(featured!.analysis.overallScore).toBeGreaterThan(0);

    const meta = await getCatalogMeta();
    expect(meta).toEqual({ listings: 22, sellers: 7, reviews: 148, cities: 5, demo: true });
  });
});

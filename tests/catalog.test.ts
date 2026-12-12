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
    expect(result.items.map((item) => [item.listing.id, item.analysis.overallScore])).toEqual([
      ["lst-iphone13-clean", 93],
      ["lst-iphone13-natalia", 88],
      ["lst-iphone13-techno", 88],
      ["lst-iphone13-oksana", 76],
      ["lst-iphone13-suspect", 57],
    ]);

    const withoutBudget = await searchListings({ q: "iPhone 13" });
    expect(withoutBudget.total).toBe(6);
    expect(withoutBudget.items.map((item) => item.listing.id)).toContain("lst-iphone13-pro-dmitry");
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
    expect(macbook.total).toBe(4);
    expect(macbook.items.every((item) => item.listing.title.includes("Air") && item.listing.title.includes("M2"))).toBe(true);
    expect(macbook.items.map((item) => item.listing.id)).toEqual(
      expect.arrayContaining([
        "lst-macbook-air-m2",
        "lst-macbook-air-m2-8-512-dmitry",
        "lst-macbook-air-m2-16-512-natalia",
        "lst-macbook-air-15-m2-techno",
      ]),
    );

    const ps5 = await searchListings({ q: "PlayStation 5 Slim" });
    expect(ps5.total).toBe(1);
    expect(ps5.items[0].listing.id).toBe("lst-ps5-slim");

    const macbookPro = await searchListings({ q: "MacBook Pro 14" });
    expect(macbookPro.total).toBe(12);
    expect(macbookPro.items.every((item) => item.listing.title.includes("MacBook Pro 14"))).toBe(true);
    expect(macbookPro.items.map((item) => item.listing.id)).toEqual(
      expect.arrayContaining([
        "lst-macbook-pro-14",
        "lst-macbook-pro-14-m2",
        "lst-macbook-pro-14-m2-16-512-dmitry",
        "lst-macbook-pro-14-m3-8-512-dmitry",
        "lst-macbook-pro-14-m3-pro-18-1tb-natalia",
        "lst-macbook-pro-14-m4",
        "lst-macbook-pro-14-m4-16-512-dmitry",
        "lst-macbook-pro-14-m4-pro-24-1tb-natalia",
        "lst-macbook-pro-14-m5",
        "lst-macbook-pro-14-m5-24-512-natalia",
        "lst-macbook-pro-14-m5-32-1tb-techno",
        "lst-macbook-pro-14-m5-32-1tb-oksana",
      ]),
    );

    const switchOled = await searchListings({ q: "Nintendo Switch OLED" });
    expect(switchOled.total).toBe(1);
    expect(switchOled.items[0].listing.id).toBe("lst-switch-oled");

    const dyson = await searchListings({ q: "Dyson V15 Detect" });
    expect(dyson.total).toBe(1);
    expect(dyson.items[0].listing.id).toBe("lst-dyson-v15");

    const airpods = await searchListings({ q: "AirPods Max" });
    expect(airpods.total).toBe(1);
    expect(airpods.items[0].listing.id).toBe("lst-airpods-max");

    const iphoneAir = await searchListings({ q: "iPhone Air" });
    expect(iphoneAir.total).toBe(1);
    expect(iphoneAir.items[0].listing.id).toBe("lst-iphone-air-oksana");
  });

  it("широкие запросы MacBook и поколения M1–M5", async () => {
    const macbookPages = await Promise.all(
      [1, 2, 3].map((page) => searchListings({ q: "MacBook", page })),
    );
    const allMacbooks = macbookPages.flatMap((page) => page.items);
    expect(macbookPages[0].total).toBe(36);
    expect(allMacbooks).toHaveLength(36);
    expect(allMacbooks.every((item) => item.listing.category === "laptops")).toBe(true);
    expect(allMacbooks.map((item) => item.listing.id)).toEqual(
      expect.arrayContaining([
        "lst-macbook-air-m1",
        "lst-macbook-pro-13-m1",
        "lst-macbook-air-m2",
        "lst-macbook-pro-14-m2",
        "lst-macbook-air-m3",
        "lst-macbook-pro-14",
        "lst-macbook-air-m4",
        "lst-macbook-pro-14-m4",
        "lst-macbook-pro-16-m4-max",
        "lst-macbook-pro-14-m5",
        "lst-macbook-air-missing",
        "lst-macbook-air-m1-8-512-dmitry",
        "lst-macbook-pro-16-m2-max-techno",
        "lst-macbook-pro-14-m3-pro-18-1tb-natalia",
        "lst-macbook-pro-16-m4-max-48-2tb-techno",
        "lst-macbook-pro-16-m5-max-48-2tb-dmitry",
        "lst-macbook-pro-14-m5-32-1tb-oksana",
      ]),
    );

    const generationCounts: Record<string, number> = { M1: 6, M2: 7, M3: 8, M4: 9, M5: 5 };
    for (const [generation, expectedCount] of Object.entries(generationCounts)) {
      const result = await searchListings({ q: `MacBook ${generation}` });
      expect(result.total).toBe(expectedCount);
      expect(result.items.every((item) => item.listing.title.includes(generation))).toBe(true);
    }

    const m3 = await searchListings({ q: "MacBook M3" });
    expect(m3.items.every((item) => !/M2|M4|M5/.test(item.listing.title))).toBe(true);

    const latest = await searchListings({ q: "MacBook M5" });
    expect(latest.total).toBe(5);
    expect(latest.items.map((item) => item.listing.id)).toContain("lst-macbook-pro-14-m5");
  });

  it("широкий запрос iPhone и поколения 13–17 + Air", async () => {
    const firstPage = await searchListings({ q: "iPhone", page: 1 });
    const secondPage = await searchListings({ q: "iPhone", page: 2 });
    expect(firstPage.total).toBe(16);
    const allIds = [...firstPage.items, ...secondPage.items].map((item) => item.listing.id);
    expect(allIds).toEqual(
      expect.arrayContaining([
        "lst-iphone12-marina",
        "lst-iphone13-suspect",
        "lst-iphone13-clean",
        "lst-iphone14-techno",
        "lst-iphone14-pro-natalia",
        "lst-iphone15-techno",
        "lst-iphone15-pro-max-dmitry",
        "lst-iphone16-natalia",
        "lst-iphone16-pro-dmitry",
        "lst-iphone17-techno",
        "lst-iphone17-pro-max-dmitry",
        "lst-iphone-air-oksana",
      ]),
    );

    const generations: Record<string, string[]> = {
      "iPhone 14": ["lst-iphone14-techno", "lst-iphone14-pro-natalia"],
      "iPhone 15": ["lst-iphone15-techno", "lst-iphone15-pro-max-dmitry"],
      "iPhone 16": ["lst-iphone16-natalia", "lst-iphone16-pro-dmitry"],
      "iPhone 17": ["lst-iphone17-techno", "lst-iphone17-pro-max-dmitry"],
    };
    for (const [query, expectedIds] of Object.entries(generations)) {
      const result = await searchListings({ q: query });
      expect(result.total).toBe(expectedIds.length);
      expect(result.items.map((item) => item.listing.id).sort()).toEqual([...expectedIds].sort());
    }

    const latest = await searchListings({ q: "iPhone 17 Pro Max" });
    expect(latest.total).toBe(1);
    expect(latest.items[0].listing.id).toBe("lst-iphone17-pro-max-dmitry");
  });

  it("новые лоты консистентны: 40–70 слов, полные характеристики, без копипаста", async () => {
    const newIds = [
      "lst-macbook-air-m1",
      "lst-macbook-pro-13-m1",
      "lst-macbook-air-m3",
      "lst-macbook-air-m4",
      "lst-macbook-pro-14-m2",
      "lst-macbook-pro-14-m4",
      "lst-macbook-pro-16-m4-max",
      "lst-macbook-pro-14-m5",
      "lst-iphone14-pro-natalia",
      "lst-iphone15-techno",
      "lst-iphone15-pro-max-dmitry",
      "lst-iphone16-natalia",
      "lst-iphone16-pro-dmitry",
      "lst-iphone17-techno",
      "lst-iphone17-pro-max-dmitry",
      "lst-iphone-air-oksana",
    ];

    for (const id of newIds) {
      const detail = await getListingDetail(id);
      expect(detail, id).not.toBeNull();
      const item = detail!;
      expect(item.listing.marketPrice, id).toBeGreaterThan(0);
      expect(item.listing.images.length, id).toBeGreaterThan(0);
      expect(item.analysis.descriptionQuality.wordCount, id).toBeGreaterThanOrEqual(40);
      expect(item.analysis.descriptionQuality.wordCount, id).toBeLessThanOrEqual(70);
      expect(item.analysis.descriptionQuality.suspiciousPhrases, id).toEqual([]);
      expect(item.analysis.descriptionQuality.duplicateOf, id).toBeUndefined();
      expect(item.analysis.photos.mismatch, id).toBe(false);

      const labels = item.listing.characteristics.map((characteristic) => characteristic.label);
      const required =
        item.listing.category === "laptops"
          ? ["Процессор", "Память", "Накопитель", "Состояние", "Аккумулятор", "Комплектация"]
          : ["Модель", "Память", "Состояние", "Аккумулятор", "Комплектация"];
      expect(labels, id).toEqual(expect.arrayContaining(required));
    }

    const air = await getListingDetail("lst-iphone-air-oksana");
    expect(air!.analysis.warnings.map((warning) => warning.code)).toContain("seller_fraud_high");
  });

  it("25 новых MacBook: цены, 45–70 слов, полные характеристики, без копипаста", async () => {
    const newIds = [
      "lst-macbook-air-m1-8-512-dmitry",
      "lst-macbook-air-m1-16-512-natalia",
      "lst-macbook-pro-13-m1-8-512-techno",
      "lst-macbook-air-m1-16-512-ivan",
      "lst-macbook-air-m2-8-512-dmitry",
      "lst-macbook-air-m2-16-512-natalia",
      "lst-macbook-air-15-m2-techno",
      "lst-macbook-pro-14-m2-16-512-dmitry",
      "lst-macbook-pro-16-m2-max-techno",
      "lst-macbook-air-m3-8-512-dmitry",
      "lst-macbook-air-m3-16-512-natalia",
      "lst-macbook-air-15-m3-techno",
      "lst-macbook-pro-14-m3-8-512-dmitry",
      "lst-macbook-pro-14-m3-pro-18-1tb-natalia",
      "lst-macbook-pro-16-m3-max-techno",
      "lst-macbook-air-m4-16-512-dmitry",
      "lst-macbook-air-m4-24-512-natalia",
      "lst-macbook-air-15-m4-techno",
      "lst-macbook-pro-14-m4-16-512-dmitry",
      "lst-macbook-pro-14-m4-pro-24-1tb-natalia",
      "lst-macbook-pro-16-m4-max-48-2tb-techno",
      "lst-macbook-pro-14-m5-24-512-natalia",
      "lst-macbook-pro-14-m5-32-1tb-techno",
      "lst-macbook-pro-16-m5-max-48-2tb-dmitry",
      "lst-macbook-pro-14-m5-32-1tb-oksana",
    ];
    const forbiddenWarnings = new Set([
      "duplicate_description",
      "missing_specs",
      "no_photos",
      "suspicious_phrases",
      "price_too_low",
      "photo_mismatch",
    ]);
    const allowedFraudWarnings = new Set(["seller_fraud_medium", "seller_fraud_high"]);

    for (const id of newIds) {
      const detail = await getListingDetail(id);
      expect(detail, id).not.toBeNull();
      const item = detail!;
      const marketPrice = item.listing.marketPrice ?? 0;
      const delta = ((item.listing.price - marketPrice) / marketPrice) * 100;

      expect(marketPrice, id).toBeGreaterThan(0);
      expect(delta, id).toBeGreaterThanOrEqual(-15);
      expect(delta, id).toBeLessThanOrEqual(-3);
      expect(item.listing.images.length, id).toBe(1);
      expect(item.listing.category, id).toBe("laptops");
      expect(item.analysis.descriptionQuality.wordCount, id).toBeGreaterThanOrEqual(45);
      expect(item.analysis.descriptionQuality.wordCount, id).toBeLessThanOrEqual(70);
      expect(item.analysis.descriptionQuality.duplicateOf, id).toBeUndefined();
      expect(item.analysis.descriptionQuality.suspiciousPhrases, id).toEqual([]);
      expect(item.analysis.photos.mismatch, id).toBe(false);

      const warnings = item.analysis.warnings.map((warning) => warning.code);
      expect(warnings.filter((code) => forbiddenWarnings.has(code)), id).toEqual([]);
      expect(warnings.filter((code) => !allowedFraudWarnings.has(code)), id).toEqual([]);

      const labels = item.listing.characteristics.map((characteristic) => characteristic.label);
      expect(labels, id).toEqual(
        expect.arrayContaining(["Процессор", "Память", "Накопитель", "Состояние", "Аккумулятор", "Комплектация"]),
      );
    }

    const oksana = await getListingDetail("lst-macbook-pro-14-m5-32-1tb-oksana");
    expect(oksana!.analysis.warnings.map((warning) => warning.code)).toContain("seller_fraud_high");
  });

  it("lowRiskShare считает уникальных продавцов, а не объявления", async () => {
    const firstPage = await searchListings({ q: "", category: "smartphones", page: 1 });
    const secondPage = await searchListings({ q: "", category: "smartphones", page: 2 });
    expect(firstPage.total).toBe(17);
    const sellers = new Set(
      [...firstPage.items, ...secondPage.items].map((item) => item.seller.id),
    );
    expect(sellers.size).toBe(6);
    // 4 низкорисковых продавца из 6 уникальных; по объявлениям доля была бы выше.
    expect(firstPage.summary.lowRiskShare).toBe(67);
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
    expect(moscowOnly.total).toBe(48);
    expect(moscowOnly.items.every((item) => item.listing.city === "Москва")).toBe(true);

    const aroundMoscow = await searchListings({ q: "", city: "Москва", radiusKm: 50 });
    expect(aroundMoscow.total).toBe(55);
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
    expect(fresh.total).toBe(4);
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
    expect(first.total).toBe(63);
    expect(first.totalPages).toBe(6);
    expect(first.items).toHaveLength(12);

    const second = await searchListings({ q: "", page: 2 });
    expect(second.items).toHaveLength(12);
    expect(second.items.every((item) => !first.items.some((other) => other.listing.id === item.listing.id))).toBe(true);

    const sixth = await searchListings({ q: "", page: 6 });
    expect(sixth.items).toHaveLength(3);

    const tooFar = await searchListings({ q: "", page: 99 });
    expect(tooFar.page).toBe(6);
    expect(tooFar.items).toHaveLength(3);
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
    expect(meta).toEqual({ listings: 63, sellers: 7, reviews: 148, cities: 5, demo: true });
  });
});

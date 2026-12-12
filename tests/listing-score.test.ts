import { describe, expect, it } from "vitest";
import type { ListingAnalysis, ScoreLevel } from "../src/lib/types";
import { analyzeListing } from "../src/server/analysis/listing-score";
import { parseQuery } from "../src/server/analysis/query-parser";
import { analyzeSeller } from "../src/server/analysis/seller-trust";
import { buildDemoDataset } from "../src/server/demo/data";

const NOW = new Date("2026-04-01T10:00:00.000Z");
const data = buildDemoDataset(NOW);

function analyze(id: string, query = ""): ListingAnalysis {
  const listing = data.listings.find((item) => item.id === id);
  if (!listing) throw new Error(`Нет объявления ${id}`);
  const seller = data.sellers.find((item) => item.id === listing.sellerId);
  if (!seller) throw new Error(`Нет продавца ${listing.sellerId}`);
  const reviews = data.reviews.filter((review) => review.sellerId === seller.id);
  const sellerAnalysis = analyzeSeller(seller, reviews, { now: NOW });
  return analyzeListing({
    listing,
    seller,
    sellerAnalysis,
    parsed: parseQuery(query),
    allListings: data.listings,
    now: NOW,
  });
}

function expectedLevel(score: number): ScoreLevel {
  if (score >= 85) return "excellent";
  if (score >= 70) return "good";
  if (score >= 50) return "fair";
  return "risky";
}

describe("listing-score: взвешенная итоговая оценка", () => {
  it("содержит ровно 6 компонентов с весами 30/20/25/10/5/10", () => {
    const analysis = analyze("lst-iphone13-clean");
    expect(analysis.breakdown).toHaveLength(6);
    expect(analysis.breakdown.map((item) => item.key)).toEqual([
      "relevance",
      "price",
      "seller",
      "description",
      "freshness",
      "photos",
    ]);
    expect(analysis.breakdown.map((item) => item.weightPct)).toEqual([30, 20, 25, 10, 5, 10]);
    expect(analysis.breakdown.reduce((sum, item) => sum + item.weightPct, 0)).toBe(100);
  });

  it("итоговый балл равен сумме взвешенных компонентов", () => {
    const analysis = analyze("lst-iphone13-clean");
    const weightedSum = analysis.breakdown.reduce((sum, item) => sum + item.weightedScore, 0);
    expect(Math.round(weightedSum)).toBe(analysis.overallScore);
  });

  it("уровень соответствует порогам 85/70/50", () => {
    for (const listing of data.listings) {
      const analysis = analyze(listing.id);
      expect(analysis.level).toBe(expectedLevel(analysis.overallScore));
      expect(analysis.overallScore).toBeGreaterThanOrEqual(0);
      expect(analysis.overallScore).toBeLessThanOrEqual(100);
    }
  });

  it("подозрительный iPhone получает явные предупреждения", () => {
    const analysis = analyze("lst-iphone13-suspect", "iPhone 13");
    const codes = analysis.warnings.map((item) => item.code);
    expect(codes).toEqual(
      expect.arrayContaining([
        "price_too_low",
        "suspicious_phrases",
        "duplicate_description",
        "no_photos",
        "seller_fraud_medium",
      ]),
    );
    expect(analysis.level === "fair" || analysis.level === "risky").toBe(true);
    expect(analysis.overallScore).toBeLessThan(60);
    expect(analysis.explanation).toContain("Нет фотографий");
    expect(analysis.explanation.some((line) => line.includes("Цена ниже средней"))).toBe(true);
  });

  it("чистое объявление имеет высокий балл и не имеет риск-предупреждений", () => {
    const analysis = analyze("lst-iphone13-clean", "iPhone 13");
    expect(analysis.overallScore).toBeGreaterThanOrEqual(85);
    expect(analysis.warnings.filter((item) => item.severity === "high")).toHaveLength(0);
    expect(analysis.explanation).toContain("У продавца высокий рейтинг");
  });

  it("несоответствие фото и пропуск характеристик дают отдельные предупреждения", () => {
    expect(analyze("lst-dyson-v15").warnings.map((item) => item.code)).toContain("photo_mismatch");
    expect(analyze("lst-macbook-air-missing").warnings.map((item) => item.code)).toContain("missing_specs");
  });

  it("у продавца с высоким риском накрутки есть предупреждение о риске", () => {
    const analysis = analyze("lst-ipad-air-5");
    expect(analysis.warnings.map((item) => item.code)).toContain("seller_fraud_high");
  });
});

import { describe, expect, it } from "vitest";
import type { Seller } from "../src/lib/types";
import { analyzeSeller } from "../src/server/analysis/seller-trust";
import { buildDemoDataset } from "../src/server/demo/data";

const NOW = new Date("2026-04-01T10:00:00.000Z");
const DAY_MS = 86_400_000;
const data = buildDemoDataset(NOW);

function sellerOf(id: string): Seller {
  const found = data.sellers.find((seller) => seller.id === id);
  if (!found) throw new Error(`Нет продавца ${id}`);
  return found;
}

function reviewsOf(id: string) {
  return data.reviews.filter((review) => review.sellerId === id);
}

describe("seller-trust: индекс доверия", () => {
  it("надёжный продавец получает высокий индекс", () => {
    const analysis = analyzeSeller(sellerOf("seller-dmitry"), reviewsOf("seller-dmitry"), { now: NOW });
    expect(analysis.trustScore).toBeGreaterThanOrEqual(75);
    expect(analysis.level).toBe("high");
    expect(analysis.label).toBe("Высокая надёжность");
    expect(analysis.reviewPercentages.positive).toBeGreaterThan(80);
    expect(analysis.factors.some((factor) => factor.impact > 0)).toBe(true);
  });

  it("высокий риск накрутки заметно снижает доверие", () => {
    const seller = sellerOf("seller-dmitry");
    const clean = analyzeSeller(seller, reviewsOf("seller-dmitry"), { now: NOW });
    const withFraud = analyzeSeller(seller, reviewsOf("seller-oksana"), { now: NOW });
    expect(clean.trustScore - withFraud.trustScore).toBeGreaterThanOrEqual(15);
    expect(withFraud.fraud.level).toBe("high");
    expect(withFraud.factors.map((factor) => factor.code)).toContain("fraud_penalty");
  });

  it("старый профиль повышает доверие при прочих равных", () => {
    const seller = sellerOf("seller-dmitry");
    const oldProfile = analyzeSeller(
      { ...seller, joinedAt: new Date(NOW.getTime() - 6 * 365 * DAY_MS).toISOString() },
      reviewsOf("seller-dmitry"),
      { now: NOW },
    );
    const newProfile = analyzeSeller(
      { ...seller, joinedAt: new Date(NOW.getTime() - 30 * DAY_MS).toISOString() },
      reviewsOf("seller-dmitry"),
      { now: NOW },
    );
    expect(oldProfile.trustScore - newProfile.trustScore).toBeGreaterThanOrEqual(10);
  });

  it("низкий рейтинг честного продавца даёт низкую надёжность", () => {
    const analysis = analyzeSeller(sellerOf("seller-marina"), reviewsOf("seller-marina"), { now: NOW });
    expect(analysis.fraud.level).toBe("low");
    expect(analysis.level).toBe("low");
    expect(analysis.trustScore).toBeLessThan(58);
    expect(analysis.summary).toContain("рейтинг");
  });

  it("проценты распределения согласованы с количеством отзывов", () => {
    const analysis = analyzeSeller(sellerOf("seller-oksana"), reviewsOf("seller-oksana"), { now: NOW });
    const { positive, neutral, negative } = analysis.reviewPercentages;
    expect(positive + neutral + negative).toBeCloseTo(100, 5);
    expect(analysis.reviewDistribution.positive).toBe(63);
    expect(analysis.averageReviewRating).toBe(5);
  });
});

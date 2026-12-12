import { describe, expect, it } from "vitest";
import type { Listing } from "../src/lib/types";
import { analyzePrice, calculateMedian } from "../src/server/analysis/price";
import { buildDemoDataset } from "../src/server/demo/data";

const NOW = new Date("2026-04-01T10:00:00.000Z");
const data = buildDemoDataset(NOW);

function listing(id: string): Listing {
  const found = data.listings.find((item) => item.id === id);
  if (!found) throw new Error(`Нет объявления ${id}`);
  return found;
}

describe("price: сравнение с рынком", () => {
  it("сигнализирует о цене значительно ниже рынка", () => {
    const analysis = analyzePrice(listing("lst-iphone13-suspect"));
    expect(analysis.level).toBe("below");
    expect(analysis.deltaPercent).toBeLessThan(-35);
    expect(analysis.score).toBeLessThanOrEqual(30);
    expect(analysis.explanation).toContain("ниже");
    expect(analysis.sampleSize).toBeGreaterThan(0);
  });

  it("цена на уровне рынка получает высокий балл", () => {
    const source = listing("lst-iphone13-clean");
    const analysis = analyzePrice({ ...source, price: 44_000 });
    expect(analysis.level).toBe("at");
    expect(analysis.deltaPercent).toBe(0);
    expect(analysis.score).toBeGreaterThanOrEqual(85);
  });

  it("без marketPrice и похожих предложений возвращает unknown", () => {
    const analysis = analyzePrice(listing("lst-macbook-air-missing"));
    expect(analysis.level).toBe("unknown");
    expect(analysis.score).toBe(55);
    expect(analysis.benchmark).toBe(0);
    expect(analysis.explanation).toContain("Недостаточно данных");
  });

  it("использует медиану похожих предложений", () => {
    const source = listing("lst-macbook-air-missing");
    const analysis = analyzePrice(
      { ...source, price: 100_000 },
      { comparablePrices: [100_000, 120_000, 140_000] },
    );
    expect(analysis.benchmark).toBe(120_000);
    expect(analysis.sampleSize).toBe(3);
    expect(analysis.level).toBe("below");
    expect(analysis.deltaPercent).toBeLessThan(0);
  });

  it("медиана считается корректно для чётного и нечётного набора", () => {
    expect(calculateMedian([3, 1, 2])).toBe(2);
    expect(calculateMedian([4, 1, 3, 2])).toBe(2.5);
    expect(calculateMedian([])).toBe(0);
  });
});

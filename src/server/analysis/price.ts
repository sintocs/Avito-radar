import type { Listing, PriceAnalysis } from "../../lib/types";

export interface PriceAnalysisOptions {
  /** Цены похожих объявлений, если у объявления нет готового marketPrice. */
  comparablePrices?: number[];
  /** Сколько предложений использовано для бенчмарка (для прозрачности). */
  comparableCount?: number;
}

export function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }
  return sorted[middle];
}

function scoreForDelta(deltaPercent: number): number {
  if (deltaPercent <= -45) return 15;
  if (deltaPercent <= -35) return 30;
  if (deltaPercent <= -20) return 62;
  if (deltaPercent <= -8) return 80;
  if (deltaPercent < 8) return 92;
  if (deltaPercent < 20) return 72;
  if (deltaPercent < 35) return 52;
  return 35;
}

function levelForDelta(deltaPercent: number): PriceAnalysis["level"] {
  if (deltaPercent <= -8) return "below";
  if (deltaPercent >= 8) return "above";
  return "at";
}

function formatDelta(deltaPercent: number): string {
  return `${Math.abs(deltaPercent).toFixed(0)}%`;
}

/**
 * Сравнивает цену объявления с рыночным ориентиром.
 * Ориентир берётся из marketPrice, иначе — медиана похожих предложений.
 */
export function analyzePrice(listing: Listing, options: PriceAnalysisOptions = {}): PriceAnalysis {
  const comparables = (options.comparablePrices ?? []).filter((price) => Number.isFinite(price) && price > 0);
  const hasMarketPrice = typeof listing.marketPrice === "number" && listing.marketPrice > 0;
  const hasComparables = comparables.length >= 3;

  if (!hasMarketPrice && !hasComparables) {
    return {
      score: 55,
      benchmark: 0,
      deltaPercent: 0,
      level: "unknown",
      sampleSize: 0,
      explanation: "Недостаточно данных о рыночной цене — сравнение с рынком не выполнялось.",
    };
  }

  const benchmark = hasMarketPrice ? (listing.marketPrice as number) : calculateMedian(comparables);
  const sampleSize = hasMarketPrice ? (options.comparableCount ?? 12) : comparables.length;
  const rawDelta = ((listing.price - benchmark) / benchmark) * 100;
  const deltaPercent = Math.round(rawDelta * 10) / 10;
  const level = levelForDelta(deltaPercent);
  const score = scoreForDelta(deltaPercent);

  let explanation: string;
  if (level === "below") {
    explanation =
      deltaPercent <= -35
        ? `Цена на ${formatDelta(deltaPercent)} ниже рынка — слишком выгодно, проверьте продавца и товар.`
        : `Цена ниже средней на ${formatDelta(deltaPercent)} — выгоднее рынка.`;
  } else if (level === "above") {
    explanation = `Цена выше средней на ${formatDelta(deltaPercent)} — сравните с другими предложениями.`;
  } else {
    explanation = `Цена соответствует рынку: отклонение ${formatDelta(deltaPercent)}.`;
  }

  return {
    score,
    benchmark: Math.round(benchmark),
    deltaPercent,
    level,
    sampleSize,
    explanation,
  };
}

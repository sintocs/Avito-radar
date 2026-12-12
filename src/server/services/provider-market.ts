import { createHash } from "node:crypto";
import type { Listing } from "../../lib/types";
import { calculateMedian } from "../analysis/price";
import { stemTokenize } from "../analysis/text";
import { jsonCache } from "../cache/json-cache";
import { getMarketCacheTtlSeconds } from "../config";

interface MarketBenchmark {
  median: number;
  sampleSize: number;
}

function tokenSet(title: string): Set<string> {
  return new Set(stemTokenize(title));
}

function similarity(first: Set<string>, second: Set<string>): number {
  if (first.size === 0 || second.size === 0) return 0;
  let intersection = 0;
  for (const token of first) if (second.has(token)) intersection += 1;
  return intersection / (first.size + second.size - intersection);
}

function benchmarkKey(listing: Listing): string {
  const modelKey = [...new Set(stemTokenize(listing.title))].sort().join("|");
  const hash = createHash("sha256").update(modelKey).digest("hex").slice(0, 32);
  return `market:${listing.category}:${hash}`;
}

function readBenchmark(value: unknown): MarketBenchmark | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const median = Number(record.median);
  const sampleSize = Number(record.sampleSize);
  if (!Number.isFinite(median) || median <= 0) return null;
  if (!Number.isFinite(sampleSize) || sampleSize < 3) return null;
  return { median, sampleSize };
}

/**
 * Заполняет marketPrice для provider-объявлений медианой похожих лотов
 * из собранного окна. Оригинальный marketPrice провайдера не перезаписывается.
 * Бенчмарки кэшируются по категории/модели в JsonCache.
 */
export async function enrichProviderMarketPrices(listings: Listing[]): Promise<Listing[]> {
  const ttl = getMarketCacheTtlSeconds();
  const result: Listing[] = [];

  for (const listing of listings) {
    if (typeof listing.marketPrice === "number" && listing.marketPrice > 0) {
      result.push(listing);
      continue;
    }

    const key = benchmarkKey(listing);
    let benchmark: MarketBenchmark | null = null;
    try {
      benchmark = readBenchmark(await jsonCache.get<unknown>(key));
    } catch {
      benchmark = null;
    }

    if (!benchmark) {
      const ownTokens = tokenSet(listing.title);
      const comparablePrices = listings
        .filter((other) => other.id !== listing.id && other.category === listing.category)
        .filter((other) => similarity(ownTokens, tokenSet(other.title)) >= 0.5)
        .map((other) => other.marketPrice ?? other.price)
        .filter((price) => price > 0);

      if (comparablePrices.length >= 3) {
        benchmark = {
          median: Math.round(calculateMedian(comparablePrices)),
          sampleSize: comparablePrices.length,
        };
        try {
          await jsonCache.set(key, benchmark, ttl);
        } catch {
          // кэш не должен ломать выдачу
        }
      }
    }

    result.push(benchmark ? { ...listing, marketPrice: benchmark.median } : listing);
  }

  return result;
}

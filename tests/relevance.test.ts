import { describe, expect, it } from "vitest";
import { parseQuery } from "../src/server/analysis/query-parser";
import { evaluateRelevance, passesRelevanceFilter } from "../src/server/analysis/relevance";
import { buildDemoDataset } from "../src/server/demo/data";

const NOW = new Date("2026-04-01T10:00:00.000Z");
const data = buildDemoDataset(NOW);

function listing(id: string) {
  const found = data.listings.find((item) => item.id === id);
  if (!found) throw new Error(`Нет объявления ${id}`);
  return found;
}

describe("relevance: соответствие объявления запросу", () => {
  it("iPhone 13 полностью релевантен заголовку", () => {
    const evaluation = evaluateRelevance(listing("lst-iphone13-clean"), parseQuery("iPhone 13"));
    expect(evaluation.analysis.score).toBe(100);
    expect(evaluation.analysis.titleMatch).toBe(true);
    expect(evaluation.analysis.missingTerms).toEqual([]);
    expect(passesRelevanceFilter(evaluation, parseQuery("iPhone 13"))).toBe(true);
  });

  it("«айфон 13» совпадает с iPhone 13 через синоним", () => {
    const evaluation = evaluateRelevance(listing("lst-iphone13-clean"), parseQuery("айфон 13"));
    expect(evaluation.analysis.score).toBe(100);
    expect(evaluation.analysis.titleMatch).toBe(true);
  });

  it("объём 256 ГБ не считается найденным у версии 128 ГБ", () => {
    const parsed = parseQuery("iPhone 13 256 гб");
    const evaluation = evaluateRelevance(listing("lst-iphone13-clean"), parsed);
    expect(evaluation.analysis.missingTerms).toContain("256");
    expect(evaluation.strictMissing).toContain("256");
    expect(passesRelevanceFilter(evaluation, parsed)).toBe(false);
  });

  it("MacBook Air без M2 отсекается запросом MacBook Air M2", () => {
    const parsed = parseQuery("MacBook Air M2");
    const evaluation = evaluateRelevance(listing("lst-macbook-air-missing"), parsed);
    expect(evaluation.strictMissing).toContain("m2");
    expect(passesRelevanceFilter(evaluation, parsed)).toBe(false);
  });

  it("нерелевантная категория отсекается", () => {
    const parsed = parseQuery("Dyson V15");
    const evaluation = evaluateRelevance(listing("lst-iphone13-clean"), parsed);
    expect(evaluation.analysis.score).toBe(0);
    expect(passesRelevanceFilter(evaluation, parsed)).toBe(false);
  });

  it("alpha-модификатор Pro обязателен для iPhone 13 Pro", () => {
    const parsed = parseQuery("iPhone 13 Pro");
    const nonPro = evaluateRelevance(listing("lst-iphone13-clean"), parsed);
    expect(nonPro.strictMissing).toContain("pro");
    expect(nonPro.analysis.missingTerms).toContain("pro");
    expect(nonPro.analysis.explanation).toContain("pro");
    expect(passesRelevanceFilter(nonPro, parsed)).toBe(false);

    const pro = evaluateRelevance(listing("lst-iphone13-pro-dmitry"), parsed);
    expect(pro.analysis.score).toBe(100);
    expect(pro.analysis.missingTerms).toEqual([]);
    expect(passesRelevanceFilter(pro, parsed)).toBe(true);
  });

  it("русский синоним «про» включает strict-модификатор pro", () => {
    const parsed = parseQuery("айфон 13 про");
    expect(passesRelevanceFilter(evaluateRelevance(listing("lst-iphone13-pro-dmitry"), parsed), parsed)).toBe(true);
    expect(passesRelevanceFilter(evaluateRelevance(listing("lst-iphone13-clean"), parsed), parsed)).toBe(false);
  });

  it("без ключевых слов релевантность нейтральная", () => {
    const evaluation = evaluateRelevance(listing("lst-iphone13-clean"), parseQuery(""));
    expect(evaluation.analysis.score).toBe(70);
    expect(passesRelevanceFilter(evaluation, parseQuery(""))).toBe(true);
  });
});

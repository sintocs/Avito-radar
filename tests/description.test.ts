import { describe, expect, it } from "vitest";
import { analyzeDescription, findSuspiciousPhrases } from "../src/server/analysis/description";
import { buildDemoDataset } from "../src/server/demo/data";

const NOW = new Date("2026-04-01T10:00:00.000Z");
const data = buildDemoDataset(NOW);

function listing(id: string) {
  const found = data.listings.find((item) => item.id === id);
  if (!found) throw new Error(`Нет объявления ${id}`);
  return found;
}

describe("description: полнота, копирование и подозрительные фразы", () => {
  it("находит копирование описания у более нового объявления", () => {
    const analysis = analyzeDescription(listing("lst-iphone13-suspect"), data.listings);
    expect(analysis.duplicateOf?.listingId).toBe("lst-iphone13-clean");
    expect(analysis.duplicateOf?.similarityPercent).toBeGreaterThanOrEqual(80);
    expect(analysis.explanation).toContain("совпадает");
  });

  it("не помечает оригинал описания копией", () => {
    const analysis = analyzeDescription(listing("lst-iphone13-clean"), data.listings);
    expect(analysis.duplicateOf).toBeUndefined();
  });

  it("видит пропуск обязательных характеристик ноутбука", () => {
    const analysis = analyzeDescription(listing("lst-macbook-air-missing"), data.listings);
    expect(analysis.hasSpecifications).toBe(false);
    expect(analysis.missingSpecs).toEqual(expect.arrayContaining(["память", "процессор", "накопитель"]));
  });

  it("считает чистое объявление полным", () => {
    const analysis = analyzeDescription(listing("lst-iphone13-clean"), data.listings);
    expect(analysis.hasSpecifications).toBe(true);
    expect(analysis.missingSpecs).toEqual([]);
    expect(analysis.suspiciousPhrases).toEqual([]);
    expect(analysis.score).toBeGreaterThanOrEqual(80);
  });

  it("находит предоплату, курьера и «только сегодня»", () => {
    const phrases = findSuspiciousPhrases(listing("lst-iphone13-suspect"));
    expect(phrases.length).toBeGreaterThanOrEqual(2);
    expect(phrases.map((phrase) => phrase.label).join(" ")).toContain("предоплата");
    expect(analyzeDescription(listing("lst-iphone13-suspect"), data.listings).suspiciousPhrases).toContain("курьер");
  });
});

import { describe, expect, it } from "vitest";
import { parseQuery } from "../src/server/analysis/query-parser";

function normalizedNotes(raw: string): string {
  return parseQuery(raw).notes.join(" | ").replace(/\u00a0/g, " ");
}

describe("parseQuery: естественный язык", () => {
  it("разбирает «iPhone 13 до 45 000 рублей»", () => {
    const parsed = parseQuery("iPhone 13 до 45 000 рублей");
    expect(parsed.maxPrice).toBe(45_000);
    expect(parsed.minPrice).toBeUndefined();
    expect(parsed.keywords).toEqual(["iphone", "13"]);
    expect(parsed.category).toBe("smartphones");
    expect(normalizedNotes("iPhone 13 до 45 000 рублей")).toContain("до 45 000 ₽");
    expect(parsed.keywords).not.toContain("45");
  });

  it("понимает «айфон 13 256 гб до 45к» и сохраняет модель/объём", () => {
    const parsed = parseQuery("айфон 13 256 гб до 45к");
    expect(parsed.maxPrice).toBe(45_000);
    expect(parsed.keywords).toEqual(["айфон", "13", "256"]);
    expect(parsed.category).toBe("smartphones");
    expect(parsed.notes.some((note) => note.includes("Айфон"))).toBe(true);
  });

  it("разбирает «MacBook Air M2 новый»", () => {
    const parsed = parseQuery("MacBook Air M2 новый");
    expect(parsed.keywords).toEqual(["macbook", "air", "m2"]);
    expect(parsed.condition).toBe("new");
    expect(parsed.category).toBe("laptops");
  });

  it("разбирает «PlayStation 5 от 40 000»", () => {
    const parsed = parseQuery("PlayStation 5 от 40 000");
    expect(parsed.minPrice).toBe(40_000);
    expect(parsed.keywords).toEqual(["playstation", "5"]);
    expect(parsed.category).toBe("gaming");
  });

  it("выделяет город и состояние", () => {
    const parsed = parseQuery("iPhone 13 в Москве б/у");
    expect(parsed.city).toBe("Москва");
    expect(parsed.condition).toBe("used");
    expect(parsed.keywords).toEqual(["iphone", "13"]);
    expect(parsed.notes.some((note) => note.startsWith("Город: Москва"))).toBe(true);
  });

  it("убирает стоп-слова и не путает их с моделью", () => {
    const parsed = parseQuery("купить iPhone 13 недорого");
    expect(parsed.keywords).toEqual(["iphone", "13"]);
  });

  it("для запроса только по категории не оставляет ключевых слов", () => {
    const parsed = parseQuery("смартфон");
    expect(parsed.category).toBe("smartphones");
    expect(parsed.keywords).toEqual([]);
  });

  it("распознаёт Sony WH-1000XM5 без потери модели", () => {
    const parsed = parseQuery("Sony WH-1000XM5");
    expect(parsed.category).toBe("audio");
    expect(parsed.keywords).toContain("sony");
    expect(parsed.keywords).toContain("1000xm5");
  });

  it("поддерживает диапазон цены", () => {
    const parsed = parseQuery("iPhone от 30 000 до 45 000");
    expect(parsed.minPrice).toBe(30_000);
    expect(parsed.maxPrice).toBe(45_000);
  });

  it("понимает состояние «на запчасти»", () => {
    expect(parseQuery("iPhone 12 на запчасти").condition).toBe("for_parts");
  });
});

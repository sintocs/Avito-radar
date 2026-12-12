import { describe, expect, it } from "vitest";
import { parseApiSearchFilters } from "../src/server/api/search-filters";

function expectIssue(query: string, path: string): void {
  const result = parseApiSearchFilters(new URLSearchParams(query));
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.issues.some((issue) => issue.path === path)).toBe(true);
  }
}

describe("parseApiSearchFilters: строгая валидация REST API", () => {
  it("разбирает валидный полный набор параметров", () => {
    const result = parseApiSearchFilters(
      new URLSearchParams(
        "q=iPhone+13&minPrice=10000&maxPrice=45000&city=Москва&radiusKm=50&condition=good&category=smartphones&delivery=both&minSellerRating=4.5&publishedWithinDays=7&sort=price_asc&page=2",
      ),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.filters).toMatchObject({
        q: "iPhone 13",
        minPrice: 10_000,
        maxPrice: 45_000,
        city: "Москва",
        radiusKm: 50,
        condition: "good",
        category: "smartphones",
        delivery: "both",
        minSellerRating: 4.5,
        publishedWithinDays: 7,
        sort: "price_asc",
        page: 2,
      });
    }
  });

  it("пустой query допустим и игнорирует неизвестные параметры", () => {
    const result = parseApiSearchFilters(new URLSearchParams("utm_source=test&q="));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.filters.q).toBe("");
      expect(result.filters.page).toBeUndefined();
    }
  });

  it("отклоняет невалидный page", () => {
    expectIssue("page=0", "page");
    expectIssue("page=abc", "page");
    expectIssue("page=1.5", "page");
  });

  it("отклоняет невалидные цены и перевёрнутый диапазон", () => {
    expectIssue("minPrice=abc", "minPrice");
    expectIssue("maxPrice=12.5", "maxPrice");
    expectIssue("minPrice=50000&maxPrice=10000", "maxPrice");
  });

  it("отклоняет невалидные sort/city/radiusKm", () => {
    expectIssue("sort=cheapest", "sort");
    expectIssue("city=Атлантида", "city");
    expectIssue("radiusKm=30", "radiusKm");
  });

  it("отклоняет невалидные condition/category/delivery", () => {
    expectIssue("condition=broken", "condition");
    expectIssue("category=spaceships", "category");
    expectIssue("delivery=teleport", "delivery");
  });

  it("отклоняет невалидные minSellerRating/publishedWithinDays", () => {
    expectIssue("minSellerRating=4.9.1", "minSellerRating");
    expectIssue("minSellerRating=6", "minSellerRating");
    expectIssue("publishedWithinDays=2", "publishedWithinDays");
  });

  it("отклоняет слишком длинный q", () => {
    expectIssue(`q=${"a".repeat(201)}`, "q");
  });

  it("принимает дробный рейтинг с запятой", () => {
    const result = parseApiSearchFilters(new URLSearchParams("minSellerRating=4,5"));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.filters.minSellerRating).toBe(4.5);
  });
});

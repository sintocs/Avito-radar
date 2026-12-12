import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AvitoProvider } from "../src/server/providers/avito/provider";

beforeEach(() => {
  vi.stubEnv("AVITO_API_BASE_URL", "https://avito.test");
  vi.stubEnv("AVITO_OAUTH_PATH", "/token");
  vi.stubEnv("AVITO_SEARCH_PATH", "/search");
  vi.stubEnv("AVITO_CLIENT_ID", "client-id");
  vi.stubEnv("AVITO_CLIENT_SECRET", "client-secret");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function mockAvitoFetch() {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("/token")) {
      return new Response(JSON.stringify({ access_token: "token-1", expires_in: 3600 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        items: [
          {
            id: "ext-1",
            title: "iPhone 13 128 ГБ",
            description: "Описание",
            price: 50_000,
            city: "Москва",
            seller_id: "seller-1",
            published_at: "2026-03-30T10:00:00.000Z",
            market_price: 55_000,
          },
          {
            title: "iPhone 13 256 ГБ",
            description: "Описание без id",
            price: 60_000,
            city: "Москва",
            seller_id: "seller-1",
            published_at: "2026-03-29T10:00:00.000Z",
            url: "https://avito.test/item/no-id",
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  });
}

describe("AvitoProvider mapping", () => {
  it("маппит externalId, marketPrice и передаёт фильтры в query", async () => {
    const fetchMock = mockAvitoFetch();
    vi.stubGlobal("fetch", fetchMock);
    const provider = new AvitoProvider();

    const listings = await provider.searchListings({
      q: "iPhone 13",
      delivery: "both",
      radiusKm: 50,
      minSellerRating: 4.5,
      publishedWithinDays: 7,
      sort: "price_asc",
    });

    expect(listings).toHaveLength(2);
    expect(listings[0]).toMatchObject({
      id: "ext-1",
      externalId: "ext-1",
      title: "iPhone 13 128 ГБ",
      price: 50_000,
      source: "avito",
      marketPrice: 55_000,
    });
    expect(listings[1].id).toMatch(/^avito-[0-9a-f]{16}$/);
    expect(listings[1].externalId).toBe(listings[1].id);

    const searchCall = fetchMock.mock.calls
      .map((call) => call as unknown as [string, RequestInit])
      .find(([url]) => String(url).includes("/search"));
    expect(searchCall).toBeDefined();
    const url = new URL(String(searchCall?.[0]));
    expect(url.searchParams.get("delivery")).toBe("both");
    expect(url.searchParams.get("radius_km")).toBe("50");
    expect(url.searchParams.get("seller_rating_min")).toBe("4.5");
    expect(url.searchParams.get("published_within_days")).toBe("7");
    expect(url.searchParams.get("sort")).toBe("price_asc");

    const headers = new Headers(searchCall?.[1].headers);
    expect(headers.get("Authorization")).toBe("Bearer token-1");
  });

  it("детерминированный fallback id без raw id", async () => {
    const fetchMock = mockAvitoFetch();
    vi.stubGlobal("fetch", fetchMock);
    const provider = new AvitoProvider();

    const first = await provider.searchListings({ q: "iPhone" });
    const second = await provider.searchListings({ q: "iPhone" });

    expect(first[1].id).toBe(second[1].id);
    expect(first[1].id).not.toBe(first[0].id);
  });

  it("возвращает понятную ошибку, если не настроен", async () => {
    vi.stubEnv("AVITO_CLIENT_ID", "");
    const provider = new AvitoProvider();
    expect(provider.isConfigured()).toBe(false);
    await expect(provider.searchListings({ q: "iPhone" })).rejects.toMatchObject({
      code: "PROVIDER_NOT_CONFIGURED",
    });
  });
});

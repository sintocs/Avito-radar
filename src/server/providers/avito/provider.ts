import type {
  Condition,
  DeliveryType,
  Listing,
  ListingCategory,
  SearchFilters,
  Seller,
  SellerReview,
} from "../../../lib/types";
import { createHash } from "node:crypto";
import { ProviderNotConfiguredError, ProviderRequestError, type ListingProvider, type ProviderSearchOptions } from "../types";

const DEFAULT_TIMEOUT_MS = 10_000;

interface RawRecord {
  [key: string]: unknown;
}

interface TokenState {
  accessToken: string;
  expiresAt: number;
}

function readString(record: RawRecord, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return undefined;
}

function readNumber(record: RawRecord, ...keys: string[]): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value.replace(/[^\d.-]/g, ""));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function mapCondition(value: string | undefined): Condition {
  const normalized = (value ?? "").toLowerCase();
  if (normalized.includes("как нов") || normalized === "like_new") return "like_new";
  if (normalized.includes("запчаст") || normalized === "for_parts") return "for_parts";
  if (normalized.includes("нов") || normalized === "new") return "new";
  if (normalized.includes("б/у") || normalized.includes("бу") || normalized === "used") return "used";
  return "good";
}

function mapCategory(value: string | undefined, title: string): ListingCategory {
  const haystack = `${value ?? ""} ${title}`.toLowerCase();
  if (/iphone|айфон|смартфон|телефон|samsung|galaxy/.test(haystack)) return "smartphones";
  if (/macbook|ноутбук|ноут|laptop/.test(haystack)) return "laptops";
  if (/playstation|ps5|приставк|консол|nintendo|switch|xbox/.test(haystack)) return "gaming";
  if (/наушник|airpods|headphone|колонк/.test(haystack)) return "audio";
  if (/ipad|планшет|tablet/.test(haystack)) return "tablets";
  if (/dyson|пылесос|кофемашин|техник/.test(haystack)) return "appliances";
  if (/велосипед|bike|байк/.test(haystack)) return "bikes";
  if (/часы|watch/.test(haystack)) return "watches";
  if (/фотоаппарат|камера|camera|объектив/.test(haystack)) return "photo";
  return "other";
}

function mapDelivery(value: string | undefined): DeliveryType {
  const normalized = (value ?? "").toLowerCase();
  if (normalized.includes("both") || normalized.includes("оба")) return "both";
  if (normalized.includes("pickup") || normalized.includes("самовывоз")) return "pickup";
  if (normalized.includes("delivery") || normalized.includes("доставка")) return "delivery";
  return "both";
}

function extractImages(record: RawRecord): string[] {
  const raw = record.images ?? record.image_urls ?? record.photos;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        const image = item as RawRecord;
        return readString(image, "url", "src", "image_url");
      }
      return undefined;
    })
    .filter((item): item is string => Boolean(item));
}

function extractCharacteristics(record: RawRecord): Array<{ label: string; value: string }> {
  const raw = record.characteristics ?? record.params;
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const entry = item as RawRecord;
        const label = readString(entry, "label", "name", "title");
        const value = readString(entry, "value", "text");
        return label && value ? { label, value } : null;
      })
      .filter((item): item is { label: string; value: string } => Boolean(item));
  }
  if (raw && typeof raw === "object") {
    return Object.entries(raw as RawRecord)
      .map(([label, value]) => ({ label, value: readString({ value }, "value") ?? "" }))
      .filter((item) => item.value.length > 0);
  }
  return [];
}

/**
 * Провайдер официального API Avito.
 *
 * ВАЖНО: публичного поискового API у Avito нет — доступ к поиску оформляется
 * партнёрским соглашением. Base URL, OAuth-путь и путь поиска настраиваются
 * через переменные окружения, чтобы адаптер можно было подключить без правок кода.
 * Никакого scraping, обхода CAPTCHA или защит здесь нет.
 */
export class AvitoProvider implements ListingProvider {
  readonly name = "avito" as const;
  readonly demo = false;

  private token: TokenState | null = null;

  private get baseUrl(): string {
    return (process.env.AVITO_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
  }

  private get searchPath(): string {
    return (process.env.AVITO_SEARCH_PATH ?? "/search").trim();
  }

  private get oauthPath(): string {
    return (process.env.AVITO_OAUTH_PATH ?? "/token").trim();
  }

  private get clientId(): string {
    return (process.env.AVITO_CLIENT_ID ?? "").trim();
  }

  private get clientSecret(): string {
    return (process.env.AVITO_CLIENT_SECRET ?? "").trim();
  }

  private urlFor(path: string): string {
    return `${this.baseUrl}/${path.replace(/^\/+/, "")}`;
  }

  isConfigured(): boolean {
    return Boolean(this.baseUrl && this.clientId && this.clientSecret);
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ProviderNotConfiguredError(
        "Официальная интеграция с Avito не настроена. Задайте AVITO_API_BASE_URL, AVITO_CLIENT_ID и AVITO_CLIENT_SECRET. В демо-режиме используется DemoProvider.",
      );
    }
  }

  private async getAccessToken(): Promise<string> {
    this.assertConfigured();
    if (this.token && this.token.expiresAt > Date.now() + 30_000) {
      return this.token.accessToken;
    }

    const response = await fetch(this.urlFor(this.oauthPath), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });

    if (!response.ok) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "");
      throw new ProviderRequestError(
        `Не удалось получить OAuth-токен Avito (HTTP ${response.status}).`,
        response.status,
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
      );
    }

    const payload = (await response.json()) as RawRecord;
    const accessToken = readString(payload, "access_token");
    const expiresIn = readNumber(payload, "expires_in") ?? 3600;
    if (!accessToken) {
      throw new ProviderRequestError("Avito вернул ответ без access_token.", 502);
    }

    this.token = { accessToken, expiresAt: Date.now() + expiresIn * 1000 };
    return accessToken;
  }

  private buildSearchUrl(filters: SearchFilters): string {
    const url = new URL(this.urlFor(this.searchPath));
    if (filters.q) url.searchParams.set("q", filters.q);
    if (filters.minPrice !== undefined) url.searchParams.set("price_min", String(filters.minPrice));
    if (filters.maxPrice !== undefined) url.searchParams.set("price_max", String(filters.maxPrice));
    if (filters.city) url.searchParams.set("city", filters.city);
    if (filters.category) url.searchParams.set("category", filters.category);
    if (filters.condition) url.searchParams.set("condition", filters.condition);
    if (filters.delivery) url.searchParams.set("delivery", filters.delivery);
    if (filters.radiusKm !== undefined) url.searchParams.set("radius_km", String(filters.radiusKm));
    if (filters.minSellerRating !== undefined) {
      url.searchParams.set("seller_rating_min", String(filters.minSellerRating));
    }
    if (filters.publishedWithinDays !== undefined) {
      url.searchParams.set("published_within_days", String(filters.publishedWithinDays));
    }
    if (filters.page) url.searchParams.set("page", String(filters.page));
    url.searchParams.set("sort", filters.sort ?? "relevance");
    return url.toString();
  }

  private async requestSearch(filters: SearchFilters, retry = true): Promise<RawRecord> {
    const accessToken = await this.getAccessToken();
    const response = await fetch(this.buildSearchUrl(filters), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });

    if (response.status === 401 && retry) {
      this.token = null;
      return this.requestSearch(filters, false);
    }

    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "");
      throw new ProviderRequestError(
        "Avito ограничил частоту запросов (HTTP 429). Повторите позже.",
        429,
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 60,
      );
    }

    if (response.status >= 500) {
      throw new ProviderRequestError(`Avito временно недоступен (HTTP ${response.status}).`, response.status);
    }

    if (!response.ok) {
      throw new ProviderRequestError(`Запрос к Avito завершился ошибкой HTTP ${response.status}.`, response.status);
    }

    return (await response.json()) as RawRecord;
  }

  async searchListings(filters: SearchFilters, _options?: ProviderSearchOptions): Promise<Listing[]> {
    const payload = await this.requestSearch(filters);
    const nested = payload.data && typeof payload.data === "object" ? (payload.data as RawRecord) : payload;
    const rawItems = nested.items ?? nested.listings ?? nested.results;
    if (!Array.isArray(rawItems)) return [];
    return rawItems
      .filter((item): item is RawRecord => Boolean(item && typeof item === "object"))
      .map((item) => this.mapListing(item));
  }

  private mapListing(raw: RawRecord): Listing {
    const title = readString(raw, "title", "name") ?? "Объявление Avito";
    const city = readString(raw, "city", "location") ?? "Москва";
    const sellerId = readString(raw, "seller_id", "user_id", "sellerId") ?? "avito-seller-unknown";
    const rawId = readString(raw, "id", "listing_id");
    const url = readString(raw, "url", "link") ?? "https://www.avito.ru";
    const rawPublishedAt = readString(raw, "published_at", "publishedAt", "created_at");
    const publishedAt = rawPublishedAt ?? new Date().toISOString();
    const price = readNumber(raw, "price", "price_value") ?? 0;
    const deterministicId =
      rawId ??
      `avito-${createHash("sha256")
        .update(`${url}|${title}|${rawPublishedAt ?? ""}|${price}`)
        .digest("hex")
        .slice(0, 16)}`;

    return {
      id: deterministicId,
      externalId: rawId ?? deterministicId,
      title,
      description: readString(raw, "description", "body") ?? "",
      price,
      city,
      region: readString(raw, "region"),
      coordinates:
        readNumber(raw, "lat", "latitude") !== undefined && readNumber(raw, "lng", "longitude") !== undefined
          ? { lat: readNumber(raw, "lat", "latitude") as number, lng: readNumber(raw, "lng", "longitude") as number }
          : undefined,
      publishedAt,
      condition: mapCondition(readString(raw, "condition")),
      category: mapCategory(readString(raw, "category"), title),
      delivery: mapDelivery(readString(raw, "delivery")),
      images: extractImages(raw),
      imageLabels: [],
      url,
      sellerId,
      characteristics: extractCharacteristics(raw),
      viewsCount: readNumber(raw, "views_count", "views"),
      source: "avito",
      marketPrice: readNumber(raw, "market_price", "price_benchmark"),
    };
  }

  async getSeller(_id: string): Promise<Seller | null> {
    this.assertConfigured();
    throw new ProviderNotConfiguredError(
      "Профиль продавца через официальный API Avito не настроен: уточните endpoint в партнёрской документации и добавьте его в AvitoProvider.",
    );
  }

  async getSellerReviews(_sellerId: string): Promise<SellerReview[]> {
    this.assertConfigured();
    throw new ProviderNotConfiguredError(
      "Отзывы продавца через официальный API Avito не настроены: доступ зависит от партнёрского тарифа.",
    );
  }
}

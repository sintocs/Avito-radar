import type { Listing, SearchFilters, Seller, SellerReview } from "../../lib/types";

export interface ProviderSearchOptions {
  bypassCache?: boolean;
}

/**
 * Абстракция источника объявлений.
 * Demo — локальные фикстуры; Avito — только официальный API (без scraping).
 */
export interface ListingProvider {
  readonly name: "demo" | "avito";
  readonly demo: boolean;
  isConfigured(): boolean;
  searchListings(filters: SearchFilters, options?: ProviderSearchOptions): Promise<Listing[]>;
  getSeller(id: string): Promise<Seller | null>;
  getSellerReviews(sellerId: string): Promise<SellerReview[]>;
}

export class ProviderNotConfiguredError extends Error {
  readonly code = "PROVIDER_NOT_CONFIGURED";

  constructor(message: string) {
    super(message);
    this.name = "ProviderNotConfiguredError";
  }
}

export class ProviderRequestError extends Error {
  readonly code = "PROVIDER_REQUEST_FAILED";

  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ProviderRequestError";
  }
}

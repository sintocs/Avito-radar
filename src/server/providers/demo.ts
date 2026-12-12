import type { Listing, SearchFilters, Seller, SellerReview } from "../../lib/types";
import { getDemoDataset } from "../demo/data";
import { parseQuery } from "../analysis/query-parser";
import { stemTokenize } from "../analysis/text";
import type { ListingProvider, ProviderSearchOptions } from "./types";

/** Провайдер демо-данных: те же фикстуры, что использует каталог. */
export class DemoProvider implements ListingProvider {
  readonly name = "demo" as const;
  readonly demo = true;

  isConfigured(): boolean {
    return true;
  }

  async searchListings(filters: SearchFilters, _options?: ProviderSearchOptions): Promise<Listing[]> {
    const data = getDemoDataset();
    const parsed = parseQuery(filters.q ?? "");
    const keywords = parsed.keywords.map((keyword) => stemTokenize(keyword)).flat();

    return data.listings.filter((listing) => {
      if (filters.minPrice !== undefined && listing.price < filters.minPrice) return false;
      if (filters.maxPrice !== undefined && listing.price > filters.maxPrice) return false;
      if (filters.city && listing.city !== filters.city) return false;
      if (filters.condition && listing.condition !== filters.condition) return false;
      if (filters.category && listing.category !== filters.category) return false;
      if (filters.delivery) {
        if (filters.delivery === "both" && listing.delivery !== "both") return false;
        if (filters.delivery === "delivery" && listing.delivery === "pickup") return false;
        if (filters.delivery === "pickup" && listing.delivery === "delivery") return false;
      }
      if (keywords.length > 0) {
        const tokens = new Set([
          ...stemTokenize(listing.title),
          ...stemTokenize(listing.description),
          ...listing.characteristics.flatMap((item) => stemTokenize(`${item.label} ${item.value}`)),
        ]);
        if (!keywords.every((keyword) => tokens.has(keyword))) return false;
      }
      return true;
    });
  }

  async getSeller(id: string): Promise<Seller | null> {
    return getDemoDataset().sellers.find((seller) => seller.id === id) ?? null;
  }

  async getSellerReviews(sellerId: string): Promise<SellerReview[]> {
    return getDemoDataset().reviews.filter((review) => review.sellerId === sellerId);
  }
}

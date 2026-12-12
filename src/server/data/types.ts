import type { Listing, Seller, SellerReview } from "../../lib/types";

export interface CatalogData {
  listings: Listing[];
  sellers: Seller[];
  reviews: SellerReview[];
  demo: boolean;
}

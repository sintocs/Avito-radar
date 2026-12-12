import type { Listing, Seller, SellerReview } from "../../lib/types";
import type { CatalogData } from "../data/types";

const REGISTRY_TTL_MS = 10 * 60 * 1000;
const MAX_LISTINGS = 500;

interface Timed<T> {
  value: T;
  storedAt: number;
}

const listingRegistry = new Map<string, Timed<Listing>>();
const sellerRegistry = new Map<string, Timed<Seller>>();
const reviewsRegistry = new Map<string, Timed<SellerReview[]>>();

function isFresh<T>(entry: Timed<T>, now: number): boolean {
  return now - entry.storedAt <= REGISTRY_TTL_MS;
}

function pruneRegistry(now = Date.now()): void {
  for (const [key, entry] of listingRegistry) {
    if (!isFresh(entry, now)) listingRegistry.delete(key);
  }
  for (const [key, entry] of sellerRegistry) {
    if (!isFresh(entry, now)) sellerRegistry.delete(key);
  }
  for (const [key, entry] of reviewsRegistry) {
    if (!isFresh(entry, now)) reviewsRegistry.delete(key);
  }
  while (listingRegistry.size > MAX_LISTINGS) {
    const oldest = listingRegistry.keys().next().value;
    if (oldest === undefined) break;
    listingRegistry.delete(oldest);
  }
}

/** Запоминает объявления/продавцов provider-выдачи для карточек и профилей. */
export function rememberProviderData(data: CatalogData): void {
  const now = Date.now();
  pruneRegistry(now);
  for (const listing of data.listings) {
    listingRegistry.delete(listing.id);
    listingRegistry.set(listing.id, { value: listing, storedAt: now });
  }
  for (const seller of data.sellers) {
    sellerRegistry.set(seller.id, { value: seller, storedAt: now });
  }
  for (const review of data.reviews) {
    const entry = reviewsRegistry.get(review.sellerId);
    if (entry) {
      if (!entry.value.some((existing) => existing.id === review.id)) {
        entry.value = [...entry.value, review];
      }
      entry.storedAt = now;
    } else {
      reviewsRegistry.set(review.sellerId, { value: [review], storedAt: now });
    }
  }
  pruneRegistry(now);
}

export function getProviderRegistryData(): CatalogData {
  const now = Date.now();
  pruneRegistry(now);
  const listings = [...listingRegistry.values()].map((entry) => entry.value);
  const sellerIds = new Set(listings.map((listing) => listing.sellerId));
  const sellers = [...sellerRegistry.values()]
    .map((entry) => entry.value)
    .filter((seller) => sellerIds.size === 0 || sellerIds.has(seller.id));
  const reviews = [...reviewsRegistry.values()].flatMap((entry) => entry.value);
  return { listings, sellers, reviews, demo: false };
}

export function getRegistryListing(id: string): Listing | null {
  pruneRegistry();
  const direct = listingRegistry.get(id);
  if (direct) return direct.value;
  for (const entry of listingRegistry.values()) {
    if (entry.value.externalId === id) return entry.value;
  }
  return null;
}

export function getRegistryListingsForSeller(sellerId: string): Listing[] {
  pruneRegistry();
  return [...listingRegistry.values()]
    .map((entry) => entry.value)
    .filter((listing) => listing.sellerId === sellerId)
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
}

export function clearProviderRegistryForTests(): void {
  listingRegistry.clear();
  sellerRegistry.clear();
  reviewsRegistry.clear();
}

import type {
  Condition,
  DeliveryType,
  Listing,
  ListingCategory,
  RatingHistoryPoint,
  ReviewDistribution,
  Seller,
  SellerReview,
} from "../../lib/types";
import type { CatalogData } from "./types";

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function asCharacteristics(value: unknown): Array<{ label: string; value: string }> {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is { label: unknown; value: unknown } => Boolean(item && typeof item === "object"))
    .map((item) => ({ label: String(item.label ?? ""), value: String(item.value ?? "") }))
    .filter((item) => item.label.length > 0);
}

function asBreakdown(value: unknown): ReviewDistribution | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  const positive = Number(record.positive);
  const neutral = Number(record.neutral);
  const negative = Number(record.negative);
  if (![positive, neutral, negative].every((item) => Number.isFinite(item))) return undefined;
  return { positive, neutral, negative };
}

function asRatingHistory(value: unknown): RatingHistoryPoint[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      period: new Date(String(item.period)).toISOString(),
      rating: Number(item.rating),
      reviewsCount: Number(item.reviewsCount),
    }))
    .filter((item) => Number.isFinite(item.rating) && Number.isFinite(item.reviewsCount));
}

/**
 * Загружает каталог из PostgreSQL (DATA_MODE=database).
 * В демо-режиме этот код не вызывается.
 */
export async function loadDatabaseCatalog(): Promise<CatalogData> {
  const { prisma } = await import("../db/client");
  const [sellerRows, listingRows, reviewRows] = await Promise.all([
    prisma.seller.findMany({ orderBy: { id: "asc" } }),
    prisma.listing.findMany({ orderBy: { publishedAt: "desc" } }),
    prisma.review.findMany({ orderBy: { publishedAt: "desc" } }),
  ]);

  const sellers: Seller[] = sellerRows.map((row) => ({
    id: row.id,
    name: row.name,
    city: row.city,
    rating: row.rating,
    reviewsCount: row.reviewsCount,
    joinedAt: row.joinedAt.toISOString(),
    activeListings: row.activeListings,
    closedDeals: row.closedDeals,
    responseTimeMinutes: row.responseTimeMinutes ?? undefined,
    isVerified: row.isVerified,
    isBusiness: row.isBusiness,
    reviewBreakdown: asBreakdown(row.reviewBreakdown),
    ratingHistory: asRatingHistory(row.ratingHistory),
  }));

  const listings: Listing[] = listingRows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    city: row.city,
    region: row.region ?? undefined,
    coordinates:
      row.lat !== null && row.lng !== null ? { lat: row.lat, lng: row.lng } : undefined,
    publishedAt: row.publishedAt.toISOString(),
    condition: row.condition as Condition,
    category: row.category as ListingCategory,
    delivery: row.delivery as DeliveryType,
    images: asStringArray(row.imageUrls),
    imageLabels: asStringArray(row.imageLabels),
    url: row.url,
    sellerId: row.sellerId,
    characteristics: asCharacteristics(row.characteristics),
    viewsCount: row.viewsCount ?? undefined,
    source: row.source === "avito" ? "avito" : "demo",
    marketPrice: row.marketPrice ?? undefined,
    externalId: row.externalId ?? undefined,
  }));

  const reviews: SellerReview[] = reviewRows.map((row) => ({
    id: row.id,
    sellerId: row.sellerId,
    authorName: row.authorName,
    rating: row.rating,
    text: row.text,
    publishedAt: row.publishedAt.toISOString(),
    authorReviewsCount: row.authorReviewsCount ?? undefined,
    authorAccountAgeDays: row.authorAccountAgeDays ?? undefined,
    dealVerified: row.dealVerified ?? undefined,
    productTitle: row.productTitle ?? undefined,
  }));

  return { sellers, listings, reviews, demo: false };
}

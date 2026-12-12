import { PrismaClient, type Prisma } from "@prisma/client";
import { buildDemoDataset } from "../src/server/demo/data";

const prisma = new PrismaClient();

async function main() {
  const dataset = buildDemoDataset(new Date());

  await prisma.$transaction(async (tx) => {
    // Пересоздаём только каталог; пользовательские аккаунты и их поиски не трогаем.
    // User.welcomeSentAt и SavedSearch.seenListingIds используют значения по умолчанию БД.
    await tx.review.deleteMany();
    await tx.ratingSnapshot.deleteMany();
    await tx.listing.deleteMany();
    await tx.priceBenchmark.deleteMany();
    await tx.seller.deleteMany();

    await tx.seller.createMany({
      data: dataset.sellers.map((seller) => ({
        id: seller.id,
        name: seller.name,
        city: seller.city,
        rating: seller.rating,
        reviewsCount: seller.reviewsCount,
        joinedAt: new Date(seller.joinedAt),
        activeListings: seller.activeListings,
        closedDeals: seller.closedDeals,
        responseTimeMinutes: seller.responseTimeMinutes ?? null,
        isVerified: Boolean(seller.isVerified),
        isBusiness: Boolean(seller.isBusiness),
        reviewBreakdown: seller.reviewBreakdown as unknown as Prisma.InputJsonValue,
        ratingHistory: seller.ratingHistory as unknown as Prisma.InputJsonValue,
      })),
    });

    await tx.listing.createMany({
      data: dataset.listings.map((listing) => ({
        id: listing.id,
        title: listing.title,
        description: listing.description,
        price: listing.price,
        city: listing.city,
        region: listing.region ?? null,
        lat: listing.coordinates?.lat ?? null,
        lng: listing.coordinates?.lng ?? null,
        publishedAt: new Date(listing.publishedAt),
        condition: listing.condition,
        category: listing.category,
        delivery: listing.delivery,
        imageUrls: listing.images as Prisma.InputJsonValue,
        imageLabels: (listing.imageLabels ?? []) as Prisma.InputJsonValue,
        url: listing.url,
        sellerId: listing.sellerId,
        characteristics: listing.characteristics as unknown as Prisma.InputJsonValue,
        viewsCount: listing.viewsCount ?? null,
        source: listing.source,
        marketPrice: listing.marketPrice ?? null,
        externalId: listing.externalId ?? null,
      })),
    });

    await tx.review.createMany({
      data: dataset.reviews.map((review) => ({
        id: review.id,
        sellerId: review.sellerId,
        authorName: review.authorName,
        rating: review.rating,
        text: review.text,
        publishedAt: new Date(review.publishedAt),
        authorReviewsCount: review.authorReviewsCount ?? null,
        authorAccountAgeDays: review.authorAccountAgeDays ?? null,
        dealVerified: review.dealVerified ?? null,
        productTitle: review.productTitle ?? null,
      })),
    });

    const snapshots = dataset.sellers.flatMap((seller) =>
      seller.ratingHistory.map((point) => ({
        id: `${seller.id}-${new Date(point.period).toISOString().slice(0, 10)}`,
        sellerId: seller.id,
        period: new Date(point.period),
        rating: point.rating,
        reviewsCount: point.reviewsCount,
      })),
    );
    await tx.ratingSnapshot.createMany({ data: snapshots });

    const benchmarks = dataset.listings
      .filter((listing) => typeof listing.marketPrice === "number")
      .map((listing) => ({
        id: `bench-${listing.id}`,
        category: listing.category,
        modelKey: listing.title.toLowerCase(),
        medianPrice: listing.marketPrice as number,
        sampleSize: 12,
      }));
    await tx.priceBenchmark.createMany({ data: benchmarks });
  });

  console.log(
    `Демо-каталог загружен: ${dataset.sellers.length} продавцов, ${dataset.listings.length} объявлений, ${dataset.reviews.length} отзывов.`,
  );
}

main()
  .catch((error) => {
    console.error("Не удалось выполнить seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

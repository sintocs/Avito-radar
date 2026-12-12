-- AlterTable
ALTER TABLE "User" ADD COLUMN     "welcomeSentAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "SavedSearch" ADD COLUMN     "seenListingIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "externalId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Listing_externalId_key" ON "Listing"("externalId");


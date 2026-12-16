-- CreateEnum
CREATE TYPE "CustomServiceType" AS ENUM ('PERSONALISED_GARMENT', 'TEXTILE_GIFT_ACCESSORY', 'DIY_KIT');

-- CreateEnum
CREATE TYPE "CustomFulfilmentMethod" AS ENUM ('STUDIO_VISIT', 'STUDIO_SOURCED_ONLINE', 'DIY_KIT');

-- AlterTable: Additive extension preserving all existing Phase 1 rows
ALTER TABLE "custom_commissions"
  ADD COLUMN "serviceType" "CustomServiceType" NOT NULL DEFAULT 'TEXTILE_GIFT_ACCESSORY',
  ADD COLUMN "fulfilmentMethod" "CustomFulfilmentMethod" NOT NULL DEFAULT 'STUDIO_SOURCED_ONLINE',
  ADD COLUMN "garmentType" TEXT,
  ADD COLUMN "garmentSize" TEXT,
  ADD COLUMN "garmentColor" TEXT,
  ADD COLUMN "fitPreference" TEXT,
  ADD COLUMN "fabricPreference" TEXT,
  ADD COLUMN "embroideryStyle" TEXT,
  ADD COLUMN "embroideryPlacement" TEXT,
  ADD COLUMN "embroideryDimensions" TEXT,
  ADD COLUMN "threadColors" TEXT,
  ADD COLUMN "personalisationText" TEXT,
  ADD COLUMN "textileItemType" TEXT,
  ADD COLUMN "giftOccasion" TEXT,
  ADD COLUMN "diyKitSpecs" JSONB,
  ADD COLUMN "preferredVisitDate" TIMESTAMP(3),
  ADD COLUMN "preferredVisitTime" TEXT,
  ADD COLUMN "visitNotes" TEXT,
  ADD COLUMN "garmentSourcingStatus" TEXT,
  ADD COLUMN "sourcingNotes" TEXT,
  ADD COLUMN "supplierDetails" TEXT,
  ADD COLUMN "estimatedGarmentCost" DECIMAL(10,2);

ALTER TABLE "custom_commissions"
  ALTER COLUMN "category" SET DEFAULT 'OTHER',
  ALTER COLUMN "dimensions" DROP NOT NULL,
  ALTER COLUMN "colorPalette" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "custom_commissions_serviceType_idx" ON "custom_commissions"("serviceType");

-- CreateIndex
CREATE INDEX "custom_commissions_fulfilmentMethod_idx" ON "custom_commissions"("fulfilmentMethod");

-- CreateIndex
CREATE INDEX "custom_commissions_garmentType_idx" ON "custom_commissions"("garmentType");

-- CreateIndex
CREATE INDEX "custom_commissions_textileItemType_idx" ON "custom_commissions"("textileItemType");

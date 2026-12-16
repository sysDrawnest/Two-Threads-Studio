-- CreateEnum
CREATE TYPE "CustomCommissionStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'NEEDS_INFORMATION', 'DECLINED');

-- CreateEnum
CREATE TYPE "CustomCommissionCategory" AS ENUM ('EMBROIDERY_ARTWORK', 'PERSONALISED_HOOP', 'TEXTILE_DECOR', 'WEDDING_GIFT', 'CORPORATE_BULK', 'OTHER');

-- CreateTable
CREATE TABLE "custom_commissions" (
    "id" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "userId" TEXT,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "category" "CustomCommissionCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "dimensions" TEXT NOT NULL,
    "colorPalette" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "budgetRange" TEXT,
    "desiredCompletionDate" TIMESTAMP(3),
    "referenceImages" JSONB NOT NULL DEFAULT '[]',
    "status" "CustomCommissionStatus" NOT NULL DEFAULT 'SUBMITTED',
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "custom_commissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "custom_commissions_referenceNumber_key" ON "custom_commissions"("referenceNumber");

-- CreateIndex
CREATE INDEX "custom_commissions_userId_idx" ON "custom_commissions"("userId");

-- CreateIndex
CREATE INDEX "custom_commissions_status_idx" ON "custom_commissions"("status");

-- CreateIndex
CREATE INDEX "custom_commissions_category_idx" ON "custom_commissions"("category");

-- CreateIndex
CREATE INDEX "custom_commissions_createdAt_idx" ON "custom_commissions"("createdAt");

-- AddForeignKey
ALTER TABLE "custom_commissions" ADD CONSTRAINT "custom_commissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

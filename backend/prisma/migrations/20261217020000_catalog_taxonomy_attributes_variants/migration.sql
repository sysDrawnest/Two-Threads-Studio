-- Additive migration: Product Catalogue Taxonomy, Department Hierarchy, Category-Aware Attributes & Variant Options
-- Preserves all existing categories, products, variants, cart items, and historical order records.

-- 1. Create CatalogDepartment Enum
DO $$ BEGIN
  CREATE TYPE "CatalogDepartment" AS ENUM (
    'MEN',
    'WOMEN',
    'UNISEX',
    'KIDS',
    'HOME_DECOR',
    'ART',
    'CRAFT_SUPPLIES',
    'OTHER'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Extend categories table
ALTER TABLE "categories"
  ADD COLUMN IF NOT EXISTS "department" "CatalogDepartment" NOT NULL DEFAULT 'OTHER',
  ADD COLUMN IF NOT EXISTS "parentId" TEXT,
  ADD COLUMN IF NOT EXISTS "productTypeHint" TEXT,
  ADD COLUMN IF NOT EXISTS "attributeSchema" JSONB;

DO $$ BEGIN
  ALTER TABLE "categories"
    ADD CONSTRAINT "categories_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "categories"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "categories_department_idx" ON "categories"("department");
CREATE INDEX IF NOT EXISTS "categories_parentId_idx" ON "categories"("parentId");

-- 3. Extend products table
ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "department" "CatalogDepartment",
  ADD COLUMN IF NOT EXISTS "productType" TEXT,
  ADD COLUMN IF NOT EXISTS "attributes" JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "customizationConfig" JSONB;

CREATE INDEX IF NOT EXISTS "products_department_idx" ON "products"("department");
CREATE INDEX IF NOT EXISTS "products_productType_idx" ON "products"("productType");

-- 4. Extend product_variants table
ALTER TABLE "product_variants"
  ADD COLUMN IF NOT EXISTS "options" JSONB;

-- 5. Safe non-destructive metadata backfill for existing categories
UPDATE "categories"
SET "department" = 'CRAFT_SUPPLIES', "productTypeHint" = 'DIY_KIT'
WHERE "slug" IN ('embroidery-kits', 'diy-kits') AND "department" = 'OTHER';

UPDATE "categories"
SET "department" = 'ART', "productTypeHint" = 'LIPPAN_ART'
WHERE "slug" = 'lippan-art' AND "department" = 'OTHER';

UPDATE "categories"
SET "department" = 'HOME_DECOR', "productTypeHint" = 'HOME_DECOR'
WHERE "slug" IN ('crochet', 'macrame', 'bouquet', 'home-decor') AND "department" = 'OTHER';

UPDATE "categories"
SET "department" = 'UNISEX', "productTypeHint" = 'APPAREL'
WHERE "slug" = 'clothing' AND "department" = 'OTHER';

UPDATE "categories"
SET "department" = 'UNISEX', "productTypeHint" = 'HANDKERCHIEF'
WHERE "slug" = 'handkerchiefs' AND "department" = 'OTHER';

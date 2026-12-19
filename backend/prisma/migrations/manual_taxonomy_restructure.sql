-- Two Threads Studio — Safe Additive Taxonomy Migration
-- IMPORTANT: Do NOT reset or truncate the database.
-- Run this script ONLY after reviewing the audit mapping and backing up the database.

-- 1. Add canonical department enum values (additive, zero-downtime in PostgreSQL)
-- Legacy values (UNISEX, HOME_DECOR, CRAFT_SUPPLIES, OTHER) are intentionally retained
-- for backward compatibility until all clients and rows are migrated.
ALTER TYPE "CatalogDepartment" ADD VALUE IF NOT EXISTS 'HOME_LIVING';
ALTER TYPE "CatalogDepartment" ADD VALUE IF NOT EXISTS 'CRAFT_DIY';

-- 2. Optional: backfill canonical department values from legacy values
-- (Uncomment only after Prisma schema is regenerated and backend is redeployed with the new enum values.)
-- UPDATE categories SET department = 'HOME_LIVING' WHERE department = 'HOME_DECOR';
-- UPDATE categories SET department = 'CRAFT_DIY' WHERE department = 'CRAFT_SUPPLIES';
-- UPDATE products SET department = 'HOME_LIVING' WHERE department = 'HOME_DECOR';
-- UPDATE products SET department = 'CRAFT_DIY' WHERE department = 'CRAFT_SUPPLIES';

-- 3. Recommended curated collections (safe upsert)
INSERT INTO collections (id, name, slug, description, "isActive", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('col-new-arrivals', 'New Arrivals', 'new-arrivals', 'Latest handmade releases from Two Threads Studio.', true, 1, NOW(), NOW()),
  ('col-best-sellers', 'Best Sellers', 'best-sellers', 'Most-loved handcrafted pieces.', true, 2, NOW(), NOW()),
  ('col-gift-collection', 'Gift Collection', 'gift-collection', 'Thoughtfully curated handmade gifts and boxes.', true, 3, NOW(), NOW()),
  ('col-seasonal', 'Seasonal Collections', 'seasonal-collections', 'Seasonal artisan editions.', true, 4, NOW(), NOW()),
  ('col-crochet', 'Crochet Collection', 'crochet-collection', 'Handmade crochet apparel, bouquets, and home accents.', true, 5, NOW(), NOW()),
  ('col-handmade', 'Handmade Collection', 'handmade-collection', 'Small-batch pieces handcrafted by studio artisans.', true, 6, NOW(), NOW()),
  ('col-limited', 'Limited Editions', 'limited-editions', 'Small-run collector pieces and bespoke editions.', true, 7, NOW(), NOW())
ON CONFLICT (slug) DO NOTHING;

-- 4. Reverse / Rollback reference
-- Note: PostgreSQL does not support dropping enum values directly without recreating the type.
-- To roll back data updates:
-- UPDATE categories SET department = 'HOME_DECOR' WHERE department = 'HOME_LIVING';
-- UPDATE categories SET department = 'CRAFT_SUPPLIES' WHERE department = 'CRAFT_DIY';
-- UPDATE products SET department = 'HOME_DECOR' WHERE department = 'HOME_LIVING';
-- UPDATE products SET department = 'CRAFT_SUPPLIES' WHERE department = 'CRAFT_DIY';

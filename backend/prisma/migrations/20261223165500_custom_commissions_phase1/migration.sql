-- Additive enum-only migration for Custom Commissions (Phase 1)
-- Safe & backward compatible: does not alter or delete any existing rows or columns.
-- Note: On PostgreSQL, apply this migration BEFORE deploying backend code that writes the new values.

-- Extend CustomServiceType enum
ALTER TYPE "CustomServiceType" ADD VALUE IF NOT EXISTS 'CROCHET_WEAR_BAGS';
ALTER TYPE "CustomServiceType" ADD VALUE IF NOT EXISTS 'EMBROIDERY_GIFTS';
ALTER TYPE "CustomServiceType" ADD VALUE IF NOT EXISTS 'KIDS';
ALTER TYPE "CustomServiceType" ADD VALUE IF NOT EXISTS 'HOME_ART';
ALTER TYPE "CustomServiceType" ADD VALUE IF NOT EXISTS 'OTHER';

-- Extend CustomCommissionStatus enum
ALTER TYPE "CustomCommissionStatus" ADD VALUE IF NOT EXISTS 'QUOTED';
ALTER TYPE "CustomCommissionStatus" ADD VALUE IF NOT EXISTS 'ACCEPTED';
ALTER TYPE "CustomCommissionStatus" ADD VALUE IF NOT EXISTS 'IN_PROGRESS';
ALTER TYPE "CustomCommissionStatus" ADD VALUE IF NOT EXISTS 'COMPLETED';

-- Add optional interest chip field and make email nullable for simple custom enquiries
ALTER TABLE "custom_commissions"
  ADD COLUMN IF NOT EXISTS "interest" TEXT,
  ALTER COLUMN "email" DROP NOT NULL,
  ALTER COLUMN "description" SET DEFAULT '';

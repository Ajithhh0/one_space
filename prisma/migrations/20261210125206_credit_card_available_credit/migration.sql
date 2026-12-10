-- AlterTable
ALTER TABLE "CreditCard" ADD COLUMN     "availableCredit" DECIMAL(14,2);

-- Backfill: cards that already have a creditLimit start fully available,
-- since there's no transaction history to derive current utilization from.
UPDATE "CreditCard" SET "availableCredit" = "creditLimit" WHERE "creditLimit" IS NOT NULL;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "loanEmiCounted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Loan" ADD COLUMN     "lastEmiMonth" TIMESTAMP(3),
ADD COLUMN     "totalPaid" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- Backfill: seed totalPaid from the existing EMI-months-elapsed estimate so
-- already-tracked loans don't suddenly show $0 paid. Future payments build
-- on top of this via actual logged expense amounts.
UPDATE "Loan"
SET "totalPaid" = "emiAmount" * ("totalMonths" - "monthsRemaining")
WHERE "totalMonths" > "monthsRemaining";

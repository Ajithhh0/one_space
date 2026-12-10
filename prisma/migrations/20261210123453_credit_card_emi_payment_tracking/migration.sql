-- AlterTable
ALTER TABLE "CreditCardEmi" ADD COLUMN     "lastEmiMonth" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "paidEmiIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

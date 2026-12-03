-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL,
    "name" TEXT NOT NULL,
    "loanId" TEXT,
    "creditCardId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_loanId_key" ON "Category"("loanId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_creditCardId_key" ON "Category"("creditCardId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_userId_type_name_key" ON "Category"("userId", "type", "name");

-- CreateIndex
CREATE INDEX "Category_userId_type_idx" ON "Category"("userId", "type");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_creditCardId_fkey" FOREIGN KEY ("creditCardId") REFERENCES "CreditCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: one Category per distinct (userId, type, category string) already in use.
INSERT INTO "Category" ("id", "userId", "type", "name", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, "userId", "type", "category", now(), now()
FROM (SELECT DISTINCT "userId", "type", "category" FROM "Expense") AS used
ON CONFLICT ("userId", "type", "name") DO NOTHING;

-- Backfill: a category per existing Loan, reusing a matching one from the step above if present.
INSERT INTO "Category" ("id", "userId", "type", "name", "loanId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, "userId", 'EXPENSE', 'Loan: ' || "name", "id", now(), now()
FROM "Loan"
ON CONFLICT ("userId", "type", "name") DO UPDATE SET "loanId" = EXCLUDED."loanId";

-- Backfill: a category per existing CreditCard, reusing a matching one from the step above if present.
INSERT INTO "Category" ("id", "userId", "type", "name", "creditCardId", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, "userId", 'EXPENSE', 'Credit Card Bill: ' || "name", "id", now(), now()
FROM "CreditCard"
ON CONFLICT ("userId", "type", "name") DO UPDATE SET "creditCardId" = EXCLUDED."creditCardId";

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN "categoryId" TEXT;

-- Backfill: point every Expense at the Category row matching its old free-text category.
UPDATE "Expense" e
SET "categoryId" = c."id"
FROM "Category" c
WHERE c."userId" = e."userId" AND c."type" = e."type" AND c."name" = e."category";

-- AlterTable
ALTER TABLE "Expense" DROP COLUMN "category";

-- CreateIndex
CREATE INDEX "Expense_categoryId_idx" ON "Expense"("categoryId");

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'USD',
ADD COLUMN     "currencyAutoDetected" BOOLEAN NOT NULL DEFAULT false;

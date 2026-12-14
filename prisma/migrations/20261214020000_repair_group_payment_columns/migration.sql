ALTER TABLE "ExpenseSplit" ADD COLUMN IF NOT EXISTS "paymentPending" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ExpenseSplit" ADD COLUMN IF NOT EXISTS "paymentProofPath" TEXT;
ALTER TABLE "GroupExpense" ADD COLUMN IF NOT EXISTS "bankName" TEXT;
UPDATE "ExpenseSplit" AS split
SET "isSettled" = true
FROM "GroupExpense" AS expense
WHERE split."expenseId" = expense."id"
  AND split."userId" = expense."paidById";

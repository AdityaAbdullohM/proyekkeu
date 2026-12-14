ALTER TABLE "ExpenseSplit" ADD COLUMN "paymentPending" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ExpenseSplit" ADD COLUMN "paymentProofPath" TEXT;
UPDATE "ExpenseSplit" AS split SET "isSettled" = true FROM "GroupExpense" AS expense WHERE split."expenseId" = expense."id" AND split."userId" = expense."paidById";

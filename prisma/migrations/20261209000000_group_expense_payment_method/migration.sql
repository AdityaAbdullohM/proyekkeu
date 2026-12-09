CREATE TYPE "PaymentMethod" AS ENUM (
  'CASH',
  'BANK_TRANSFER',
  'DANA',
  'SHOPEEPAY',
  'QRIS',
  'OTHER'
);

ALTER TABLE "GroupExpense"
ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'CASH';

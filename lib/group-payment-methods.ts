export const GROUP_PAYMENT_METHODS = {
  CASH: "Tunai",
  BANK_TRANSFER: "Transfer bank",
  DANA: "DANA",
  SHOPEEPAY: "ShopeePay",
  QRIS: "QRIS",
  OTHER: "Lainnya",
} as const;

export type GroupPaymentMethod = keyof typeof GROUP_PAYMENT_METHODS;

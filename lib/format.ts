const idrFormatter = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });

export function formatIDR(amount: number | string) {
  return idrFormatter.format(typeof amount === "string" ? Number(amount) : amount);
}

export const rupiah = formatIDR;

export function decimalToCents(value: { toFixed(decimalPlaces: number): string }) {
  const [whole, fraction = "00"] = value.toFixed(2).split(".");
  const cents = BigInt(whole) * BigInt(100) + BigInt(fraction);
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError("The amount exceeds the safe integer range.");
  }
  return Number(cents);
}

export const dateLabel = (date: Date) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);

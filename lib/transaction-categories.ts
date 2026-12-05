export const INCOME_CATEGORIES = [
  "Gaji",
  "Usaha",
  "Freelance",
  "Investasi",
  "Bisnis",
  "Hadiah",
  "Refund",
  "Lainnya",
] as const;

export const EXPENSE_CATEGORIES = [
  "Makanan",
  "Transportasi",
  "Belanja",
  "Hunian",
  "Kesehatan",
  "Pendidikan",
  "Hiburan",
  "Tagihan",
  "Sosial",
  "Lainnya",
] as const;

export function categoriesByType(type: "INCOME" | "EXPENSE") {
  return type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

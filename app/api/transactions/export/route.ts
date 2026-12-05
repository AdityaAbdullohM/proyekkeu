import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireUser();
  const transactions = await prisma.personalTransaction.findMany({
    where: { userId: user.id },
    orderBy: { date: "desc" },
  });

  const escapeCsv = (value: string) =>
    `"${value.replaceAll('"', '""')}"`;
  const rows = [
    ["Tanggal", "Jenis", "Kategori", "Nominal", "Catatan"],
    ...transactions.map((transaction) => [
      transaction.date.toISOString().slice(0, 10),
      transaction.type === "INCOME" ? "Pemasukan" : "Pengeluaran",
      transaction.category,
      transaction.amount.toFixed(2),
      transaction.description ?? "",
    ]),
  ];
  const csv = "\uFEFF" + rows.map((row) => row.map(escapeCsv).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="transaksi-ruangsaldo.csv"',
    },
  });
}

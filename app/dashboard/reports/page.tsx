import { CashflowChart } from "@/components/cashflow-chart";
import { ExpenseChart } from "@/components/expense-chart";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await requireUser();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const chartStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [cashflow, monthly] = await Promise.all([
    prisma.personalTransaction.findMany({ where: { userId: user.id, date: { gte: chartStart, lt: nextMonth } }, select: { amount: true, type: true, date: true }, orderBy: { date: "asc" } }),
    prisma.personalTransaction.findMany({ where: { userId: user.id, type: "EXPENSE", date: { gte: monthStart, lt: nextMonth } }, select: { amount: true, category: true } }),
  ]);
  const totals = new Map<string, number>();
  for (const transaction of monthly) totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount.toNumber());
  const categoryData = [...totals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(now);
  return <main className="mx-auto min-h-screen max-w-7xl space-y-5 px-4 pb-28 sm:px-8">
    <div className="mb-6"><p className="text-sm text-zinc-500">Laporan keuangan</p><h1 className="mt-1 text-2xl font-semibold text-zinc-900">Arus kas & kategori</h1><p className="mt-1 text-sm text-zinc-500">Pergerakan enam bulan dan rincian pengeluaran {monthLabel}.</p></div>
    <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"><CashflowChart entries={cashflow.map((t) => ({ date: t.date.toISOString(), type: t.type, amount: t.amount.toNumber() }))} /></section>
    <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"><h2 className="text-base font-semibold text-zinc-900">Pengeluaran per kategori</h2><p className="mt-1 text-sm text-zinc-500">Rincian bulan {monthLabel}.</p><div className="mx-auto mt-4 w-full max-w-5xl"><ExpenseChart data={categoryData} /></div></section>
  </main>;
}

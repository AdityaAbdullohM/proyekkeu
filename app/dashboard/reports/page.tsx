import { CashflowChart } from "@/components/cashflow-chart";
import { ExpenseChart } from "@/components/expense-chart";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { ArrowDownLeft, ArrowUpRight, Layers3 } from "lucide-react";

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
  const monthlyIncome = cashflow.filter((item) => item.type === "INCOME" && item.date >= monthStart && item.date < nextMonth).reduce((sum, item) => sum + item.amount.toNumber(), 0);
  const monthlyExpenses = monthly.reduce((sum, item) => sum + item.amount.toNumber(), 0);
  const summary = [
    { label: "Pemasukan", value: monthlyIncome, icon: ArrowDownLeft, style: "border-emerald-100 bg-gradient-to-br from-emerald-50 to-white text-emerald-700", amount: "text-emerald-800" },
    { label: "Pengeluaran", value: monthlyExpenses, icon: ArrowUpRight, style: "border-orange-100 bg-gradient-to-br from-orange-50 to-white text-orange-700", amount: "text-orange-800" },
  ];
  return <main className="dashboard-enter mx-auto min-h-screen max-w-7xl space-y-5 px-4 pb-28 sm:px-8">
    <header className="rounded-3xl border border-violet-900/5 bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-5 shadow-sm shadow-violet-900/[0.025] sm:p-7">
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-violet-700">Laporan keuangan / {monthLabel}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-zinc-950 sm:text-4xl">Arus kas & kategori</h1>
      <p className="mt-2 text-sm text-zinc-500">Pantau pergerakan uang dan rincian pengeluaranmu.</p>
    </header>
    <section aria-label={`Ringkasan ${monthLabel}`} className="grid gap-3 sm:grid-cols-3">
      {summary.map(({ label, value, icon: Icon, style, amount }) => <article key={label} className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${style}`}><div className="flex items-center justify-between"><span className="text-sm font-semibold">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/80 shadow-sm"><Icon size={17} /></span></div><p className={`mt-3 break-words text-xl font-semibold tracking-tight tabular-nums ${amount}`}>{formatIDR(value)}</p><p className="mt-1 text-xs text-zinc-500">Bulan ini</p></article>)}
      <article className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-4 text-sky-700 shadow-sm sm:p-5"><div className="flex items-center justify-between"><span className="text-sm font-semibold">Kategori aktif</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/80 shadow-sm"><Layers3 size={17} /></span></div><p className="mt-3 text-xl font-semibold tracking-tight tabular-nums text-sky-800">{categoryData.length}</p><p className="mt-1 text-xs text-zinc-500">Dengan pengeluaran bulan ini</p></article>
    </section>
    <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
      <section className="min-w-0 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] sm:p-6"><CashflowChart entries={cashflow.map((t) => ({ date: t.date.toISOString(), type: t.type, amount: t.amount.toNumber() }))} /></section>
      <section className="min-w-0 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] sm:p-6"><div className="mb-3 flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-pink-100 text-pink-700"><Layers3 size={17} /></span><div><h2 className="text-base font-semibold text-zinc-900">Pengeluaran per kategori</h2><p className="mt-0.5 text-xs text-zinc-500">Rincian bulan {monthLabel}.</p></div></div><ExpenseChart data={categoryData} /></section>
    </div>
  </main>;
}

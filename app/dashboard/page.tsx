import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ChartNoAxesCombined, ReceiptText, PiggyBank, UsersRound, Wallet } from "lucide-react";
import { FinancialAmount, FinancialPrivacyToggle } from "@/components/financial-privacy";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const shortcuts = [
  { href: "/dashboard/transactions", label: "Transaksi", description: "Catat dan cari pemasukan atau pengeluaran.", icon: ReceiptText },
  { href: "/dashboard/planning", label: "Anggaran & tabungan", description: "Atur batas belanja dan target keuangan.", icon: PiggyBank },
  { href: "/dashboard/reports", label: "Laporan", description: "Lihat arus kas dan pengeluaran per kategori.", icon: ChartNoAxesCombined },
  { href: "/dashboard/groups", label: "Grup patungan", description: "Kelola pembagian pengeluaran bersama.", icon: UsersRound },
];

export default async function DashboardPage() {
  const user = await requireUser();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [profile, monthlyTransactions, transactionCount, groupCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { name: true } }),
    prisma.personalTransaction.findMany({
      where: { userId: user.id, date: { gte: monthStart, lt: nextMonth } },
      select: { amount: true, type: true },
    }),
    prisma.personalTransaction.count({ where: { userId: user.id } }),
    prisma.groupMember.count({ where: { userId: user.id } }),
  ]);
  const income = monthlyTransactions.filter((t) => t.type === "INCOME").reduce((sum, t) => sum + t.amount.toNumber(), 0);
  const expenses = monthlyTransactions.filter((t) => t.type === "EXPENSE").reduce((sum, t) => sum + t.amount.toNumber(), 0);
  const net = income - expenses;
  const name = profile?.name ?? user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "Pengguna";
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(now);

  return <main className="mx-auto min-h-screen max-w-7xl px-3 pb-24 sm:px-8 sm:pb-16">
    <section className="mb-4 flex flex-wrap items-end justify-between gap-3 rounded-xl bg-emerald-900 px-4 py-4 text-white sm:mb-6 sm:rounded-2xl sm:px-7 sm:py-8">
      <div><p className="text-xs text-emerald-200 sm:text-sm">{monthLabel}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Halo, {name}</h1><p className="mt-1.5 text-xs text-emerald-100/80 sm:mt-2 sm:text-sm">Ringkasan keuangan pribadi dan grupmu.</p></div>
      <FinancialPrivacyToggle className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white" />
    </section>

    <section aria-label="Ringkasan bulan ini" className="mb-7 grid grid-cols-2 gap-2.5 sm:mb-8 sm:grid-cols-3 sm:gap-3">
      <article className="rounded-xl border border-zinc-200 bg-white p-3.5 sm:p-5"><div className="flex items-center justify-between gap-2 text-xs text-zinc-600 sm:text-sm"><span>Pemasukan</span><ArrowDownLeft className="shrink-0 text-emerald-700" size={17} /></div><p className="mt-3 text-lg font-semibold tabular-nums text-emerald-700 sm:mt-4 sm:text-2xl"><FinancialAmount value={formatIDR(income)} /></p></article>
      <article className="rounded-xl border border-zinc-200 bg-white p-3.5 sm:p-5"><div className="flex items-center justify-between gap-2 text-xs text-zinc-600 sm:text-sm"><span>Pengeluaran</span><ArrowUpRight className="shrink-0 text-rose-700" size={17} /></div><p className="mt-3 text-lg font-semibold tabular-nums text-rose-700 sm:mt-4 sm:text-2xl"><FinancialAmount value={formatIDR(expenses)} /></p></article>
      <article className="col-span-2 rounded-xl border border-zinc-200 bg-white p-3.5 sm:col-span-1 sm:p-5"><div className="flex items-center justify-between gap-2 text-xs text-zinc-600 sm:text-sm"><span>Arus kas bersih</span><Wallet className={net >= 0 ? "shrink-0 text-emerald-700" : "shrink-0 text-rose-700"} size={17} /></div><p className={`mt-3 text-lg font-semibold tabular-nums sm:mt-4 sm:text-2xl ${net >= 0 ? "text-emerald-700" : "text-rose-700"}`}><FinancialAmount value={formatIDR(net)} /></p></article>
    </section>

    <section>
      <div className="mb-4 flex items-baseline justify-between"><div><h2 className="text-lg font-semibold text-zinc-900">Ruang kerja</h2><p className="mt-1 text-sm text-zinc-500">Pilih bagian yang ingin kamu kelola.</p></div><span className="text-xs text-zinc-500">{transactionCount} transaksi · {groupCount} grup</span></div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {shortcuts.map(({ href, label, description, icon: Icon }) => <Link className="group flex min-h-32 flex-col items-start gap-2.5 rounded-xl border border-zinc-200 bg-white p-3.5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 sm:min-h-28 sm:flex-row sm:gap-4 sm:p-5" href={href} key={href}><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-zinc-100 text-zinc-600 transition-colors group-hover:bg-emerald-100 group-hover:text-emerald-800 sm:h-10 sm:w-10"><Icon size={18} /></span><span><span className="block text-sm font-semibold leading-5 text-zinc-900 sm:text-base">{label}</span><span className="mt-1 block text-xs leading-4 text-zinc-500 sm:text-sm sm:leading-5">{description}</span></span></Link>)}
      </div>
    </section>
  </main>;
}

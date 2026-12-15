import Link from "next/link";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChartNoAxesCombined, Plus, ReceiptText, PiggyBank, UsersRound, Wallet } from "lucide-react";
import { FinancialAmount, FinancialPrivacyToggle } from "@/components/financial-privacy";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const shortcuts = [
  { href: "/dashboard/transactions", label: "Transaksi", description: "Catat pemasukan dan pengeluaran.", icon: ReceiptText, color: "bg-sky-100 text-sky-700", number: "01" },
  { href: "/dashboard/planning", label: "Anggaran & tabungan", description: "Atur batas belanja dan targetmu.", icon: PiggyBank, color: "bg-amber-100 text-amber-700", number: "02" },
  { href: "/dashboard/reports", label: "Laporan", description: "Pahami arus kas dan pola belanja.", icon: ChartNoAxesCombined, color: "bg-violet-100 text-violet-700", number: "03" },
  { href: "/dashboard/groups", label: "Grup patungan", description: "Kelola pengeluaran bersama.", icon: UsersRound, color: "bg-rose-100 text-rose-700", number: "04" },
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

  return <main className="dashboard-enter mx-auto min-h-screen max-w-7xl px-4 pb-24 sm:px-8 sm:pb-16">
    <header className="mb-7 flex flex-wrap items-center justify-between gap-4 sm:mb-9">
      <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">{monthLabel}</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.045em] text-zinc-950 sm:text-4xl">Halo, {name}</h1><p className="mt-1 text-sm text-zinc-500">Ini gambaran keuanganmu saat ini.</p></div>
      <div className="flex items-center gap-2"><FinancialPrivacyToggle /><Link href="/dashboard/transactions" aria-label="Tambah transaksi" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#163e35] px-4 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-900"><Plus size={16} /> <span className="hidden sm:inline">Transaksi</span></Link></div>
    </header>

    <section aria-label="Ringkasan bulan ini" className="dashboard-balance relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-[#123d34]/95 text-white shadow-[0_18px_50px_-36px_rgba(22,62,53,0.8)] backdrop-blur-xl sm:mb-10">
      <div aria-hidden="true" className="dashboard-glow pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full bg-emerald-300/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-emerald-300/[0.06] to-transparent" />
      <div className="relative flex flex-wrap items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
        <div className="flex items-center gap-2 text-sm text-emerald-100/75"><span className="grid h-7 w-7 place-items-center rounded-lg bg-white/10"><Wallet size={15} /></span><span>Arus kas bersih</span></div>
        <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs text-emerald-50/80">Bulan ini</span>
      </div>
      <p className={`relative px-5 pt-4 text-3xl font-semibold tracking-[-0.05em] tabular-nums sm:px-7 sm:text-[2.7rem] ${net < 0 ? "text-rose-200" : "text-white"}`}><FinancialAmount value={formatIDR(net)} /></p>
      <div className="relative mt-6 grid grid-cols-2 divide-x divide-white/10 border-t border-white/10">
        <div className="px-5 py-4 sm:px-7"><div className="flex items-center gap-2 text-xs text-emerald-100/70"><ArrowDownLeft size={15} /><span>Pemasukan</span></div><p className="mt-2 text-base font-medium tabular-nums sm:text-lg"><FinancialAmount value={formatIDR(income)} /></p></div>
        <div className="px-5 py-4 sm:px-7"><div className="flex items-center gap-2 text-xs text-emerald-100/70"><ArrowUpRight size={15} /><span>Pengeluaran</span></div><p className="mt-2 text-base font-medium tabular-nums sm:text-lg"><FinancialAmount value={formatIDR(expenses)} /></p></div>
      </div>
    </section>

    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div><h2 className="text-xl font-semibold tracking-tight text-zinc-900">Ruang kerja</h2><p className="mt-1 text-sm text-zinc-500">Semua alat keuanganmu</p></div>
        <p className="text-xs text-zinc-400">{transactionCount} transaksi · {groupCount} grup</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {shortcuts.map(({ href, label, description, icon: Icon, color }, index) => <Link style={{ animationDelay: `${120 + index * 75}ms` }} className="dashboard-card group flex min-h-24 items-center gap-4 rounded-2xl border border-white/80 bg-white/75 p-4 shadow-sm shadow-zinc-900/[0.025] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-white hover:shadow-lg hover:shadow-emerald-950/[0.07] focus-visible:outline-emerald-700 sm:p-5" href={href} key={href}>
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${color}`}><Icon size={20} strokeWidth={1.9} /></span>
          <span className="min-w-0 flex-1"><span className="block text-base font-semibold leading-5 text-zinc-900">{label}</span><span className="mt-1.5 block text-sm leading-5 text-zinc-500">{description}</span></span>
          <ArrowRight className="shrink-0 text-zinc-300 transition group-hover:translate-x-1 group-hover:text-emerald-700" size={18} />
        </Link>)}
      </div>
    </section>
  </main>;
}

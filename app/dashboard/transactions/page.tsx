import { PersonalTransactionForm } from "@/components/personal-transaction-form";
import { RecurringTransactionForm } from "@/components/recurring-transactions";
import { stopRecurringTransaction } from "@/app/actions/personal";
import { TransactionList } from "@/components/transaction-list";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/transaction-categories";
import type { Prisma } from "@prisma/client";
import { ArrowDownLeft, ArrowUpRight, ReceiptText } from "lucide-react";

export const dynamic = "force-dynamic";

type SearchParams = { q?: string; type?: string; category?: string; from?: string; to?: string; page?: string; focus?: string };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const user = await requireUser();
  const query = (params.q ?? "").trim().slice(0, 100);
  const type = params.type === "INCOME" || params.type === "EXPENSE" ? params.type : "ALL";
  const allCategories = [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])];
  const category = allCategories.includes(params.category as never) ? params.category! : "ALL";
  const validDate = (value?: string) => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value ? "" : value;
  };
  const from = validDate(params.from);
  const to = validDate(params.to);
  const focus = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.focus ?? "") ? params.focus : "";
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const pageSize = 25;

  const now = new Date();
  const dueRules = await prisma.recurringTransaction.findMany({ where: { userId: user.id, isActive: true, nextRun: { lte: now } } });
  await Promise.all(dueRules.map(async (rule) => {
    let run = rule.nextRun;
    while (run <= now) {
      const nextMonth = new Date(Date.UTC(run.getUTCFullYear(), run.getUTCMonth() + 1, 1));
      const day = Math.min(rule.dayOfMonth, new Date(Date.UTC(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth() + 1, 0)).getUTCDate());
      const nextRun = new Date(Date.UTC(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth(), day));
      const claimed = await prisma.$transaction(async (tx) => {
        const updated = await tx.recurringTransaction.updateMany({ where: { id: rule.id, nextRun: run, isActive: true }, data: { nextRun } });
        if (updated.count) await tx.personalTransaction.create({ data: { userId: user.id, amount: rule.amount, type: rule.type, category: rule.category, description: rule.description, date: run } });
        return updated.count;
      });
      if (!claimed) break;
      run = nextRun;
    }
  }));

  const endDate = to ? new Date(`${to}T00:00:00.000Z`) : null;
  if (endDate) endDate.setUTCDate(endDate.getUTCDate() + 1);
  const where: Prisma.PersonalTransactionWhereInput = {
    userId: user.id,
    ...(focus ? { id: focus } : {}),
    ...(type !== "ALL" ? { type } : {}),
    ...(category !== "ALL" ? { category } : {}),
    ...(query ? { OR: [{ category: { contains: query, mode: "insensitive" } }, { description: { contains: query, mode: "insensitive" } }] } : {}),
    ...(from || to ? { date: { ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}), ...(endDate ? { lt: endDate } : {}) } } : {}),
  };
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [transactions, total, allCount, recurringRules, monthCount] = await Promise.all([
    prisma.personalTransaction.findMany({ where, orderBy: { date: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.personalTransaction.count({ where }),
    prisma.personalTransaction.count({ where: { userId: user.id } }),
    prisma.recurringTransaction.findMany({ where: { userId: user.id, isActive: true }, orderBy: { nextRun: "asc" } }),
    prisma.personalTransaction.count({ where: { userId: user.id, date: { gte: monthStart, lt: monthEnd } } }),
  ]);

  return <main className="dashboard-enter mx-auto min-h-screen max-w-7xl px-4 pb-28 sm:px-8">
    <div className="mb-6 rounded-3xl border border-emerald-900/5 bg-gradient-to-br from-emerald-50 via-white to-cyan-50 p-5 shadow-sm shadow-emerald-900/[0.025] sm:mb-8 sm:p-7"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-emerald-700">Keuangan pribadi</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-zinc-950 sm:text-4xl">Transaksi</h1><p className="mt-1 text-sm text-zinc-500">{allCount} catatan · {monthCount} bulan ini</p></div>
    <div className="grid items-start gap-5 lg:grid-cols-12">
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] sm:p-6 lg:col-span-7"><div className="mb-3 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><ReceiptText size={19} /></span><div><h2 className="text-base font-semibold text-zinc-900">Semua transaksi</h2><p className="mt-0.5 text-xs text-zinc-500">Cari, filter, ubah, atau hapus catatan.</p></div></div><TransactionList categories={allCategories} filters={{ q: query, type, category, from, to }} page={page} pageSize={pageSize} total={total} transactions={transactions.map((t) => ({ id: t.id, amount: t.amount.toNumber(), type: t.type, category: t.category, description: t.description, date: t.date.toISOString() }))} /></section>
      <aside className="space-y-5 lg:col-span-5">
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] sm:p-6"><div className="mb-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><ArrowDownLeft size={19} /></span><div><h2 className="text-base font-semibold text-zinc-900">Catat transaksi</h2><p className="mt-0.5 text-xs text-zinc-500">Tambahkan pemasukan atau pengeluaran.</p></div></div><PersonalTransactionForm /></section>
        <section className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] sm:p-6"><div className="mb-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-700"><ArrowUpRight size={19} /></span><div><h2 className="text-base font-semibold text-zinc-900">Transaksi berulang</h2><p className="mt-0.5 text-xs text-zinc-500">Atur pemasukan atau tagihan terjadwal.</p></div></div><RecurringTransactionForm />
          {recurringRules.length > 0 && <ul className="mt-4 divide-y divide-zinc-100">{recurringRules.map((rule) => <li key={rule.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="min-w-0"><span className="block truncate font-medium text-zinc-800">{rule.description || rule.category} · {formatIDR(rule.amount.toNumber())}</span><span className="text-xs text-zinc-500">Berikutnya {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(rule.nextRun)}</span></span><form action={stopRecurringTransaction}><input type="hidden" name="id" value={rule.id} /><button className="shrink-0 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100">Hentikan</button></form></li>)}</ul>}
        </section>
      </aside>
    </div>
  </main>;
}

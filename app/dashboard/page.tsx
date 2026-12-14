import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowUpRightFromSquare,
  CalendarDays,
  ChartNoAxesCombined,
  Plus,
  UsersRound,
  Wallet,
} from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { BrandLogo } from "@/components/brand-logo";
import { ExpenseChart } from "@/components/expense-chart";
import { CashflowChart } from "@/components/cashflow-chart";
import {
  FinancialAmount,
  FinancialPrivacy,
  FinancialPrivacyToggle,
} from "@/components/financial-privacy";
import { GroupForms } from "@/components/group-forms";
import { PersonalTransactionForm } from "@/components/personal-transaction-form";
import { RecurringTransactionForm } from "@/components/recurring-transactions";
import { stopRecurringTransaction } from "@/app/actions/personal";
import { PlanningTools } from "@/components/planning-tools";
import { SignOutButton } from "@/components/sign-out-button";
import { TransactionList } from "@/components/transaction-list";
import { isAdminEmail } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { getProfileAvatarUrls } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import { getGroupTransfers } from "@/lib/groups";
import type { Prisma } from "@prisma/client";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/transaction-categories";

export const dynamic = "force-dynamic";

type DashboardSearchParams = {
  q?: string;
  type?: string;
  category?: string;
  from?: string;
  to?: string;
  page?: string;
  focus?: string;
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardSearchParams>;
}) {
  const params = await searchParams;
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
  const pageSize = 25;
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const authUser = await requireUser();
  const dueRules = await prisma.recurringTransaction.findMany({ where: { userId: authUser.id, isActive: true, nextRun: { lte: new Date() } } });
  for (const rule of dueRules) {
    let run = rule.nextRun;
    while (run <= new Date()) {
      const nextMonth = new Date(Date.UTC(run.getUTCFullYear(), run.getUTCMonth() + 1, 1));
      const day = Math.min(rule.dayOfMonth, new Date(Date.UTC(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth() + 1, 0)).getUTCDate());
      const nextRun = new Date(Date.UTC(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth(), day));
      const claimed = await prisma.$transaction(async tx => {
        const updated = await tx.recurringTransaction.updateMany({ where: { id: rule.id, nextRun: run, isActive: true }, data: { nextRun } });
        if (updated.count) await tx.personalTransaction.create({ data: { userId: authUser.id, amount: rule.amount, type: rule.type, category: rule.category, description: rule.description, date: run } });
        return updated.count;
      });
      if (!claimed) break;
      run = nextRun;
    }
  }
  const endDate = to ? new Date(`${to}T00:00:00.000Z`) : null;
  if (endDate) endDate.setUTCDate(endDate.getUTCDate() + 1);
  const transactionWhere: Prisma.PersonalTransactionWhereInput = {
    userId: authUser.id,
    ...(focus ? { id: focus } : {}),
    ...(type !== "ALL" ? { type } : {}),
    ...(category !== "ALL" ? { category } : {}),
    ...(query ? { OR: [
      { category: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
    ] } : {}),
    ...(from || to ? { date: {
      ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
      ...(endDate ? { lt: endDate } : {}),
    } } : {}),
  };
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousMonthComparableEnd = new Date(now.getFullYear(), now.getMonth() - 1, Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate()) + 1);
  const chartStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [
    profile,
    transactions,
    reviewTransactions,
    monthlyTransactions,
    previousMonthTransactions,
    cashflowTransactions,
    transactionCount,
    filteredTransactionCount,
    memberships,
    budgets,
    savingGoals,
    recurringRules,
  ] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: authUser.id },
        select: { name: true, avatarUrl: true, role: true },
      }),
      prisma.personalTransaction.findMany({
        where: transactionWhere,
        orderBy: { date: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.personalTransaction.findMany({
        where: { userId: authUser.id, OR: [{ description: null }, { description: "" }, { category: "Lainnya" }] },
        orderBy: { date: "desc" },
        take: 5,
        select: { id: true, category: true, type: true, amount: true, date: true, description: true },
      }),
      prisma.personalTransaction.findMany({
        where: {
          userId: authUser.id,
          date: { gte: monthStart, lt: nextMonthStart },
        },
        select: { amount: true, category: true, type: true },
      }),
      prisma.personalTransaction.findMany({
        where: { userId: authUser.id, date: { gte: previousMonthStart, lt: previousMonthComparableEnd } },
        select: { amount: true, type: true },
      }),
      prisma.personalTransaction.findMany({
        where: { userId: authUser.id, date: { gte: chartStart, lt: nextMonthStart } },
        select: { amount: true, type: true, date: true },
        orderBy: { date: "asc" },
      }),
      prisma.personalTransaction.count({ where: { userId: authUser.id } }),
      prisma.personalTransaction.count({ where: transactionWhere }),
      prisma.groupMember.findMany({
        where: { userId: authUser.id },
        include: {
          group: {
            select: {
              id: true,
              name: true,
              description: true,
              inviteCode: true,
              _count: { select: { members: true } },
            },
          },
        },
        orderBy: { group: { createdAt: "desc" } },
      }),
      prisma.budget.findMany({
        where: { userId: authUser.id, month: monthStart },
        orderBy: { category: "asc" },
      }),
      prisma.savingGoal.findMany({
        where: { userId: authUser.id },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.recurringTransaction.findMany({ where: { userId: authUser.id, isActive: true }, orderBy: { nextRun: "asc" } }),
    ]);

  const isAdmin = isAdminEmail(authUser.email) || profile?.role === "ADMIN";

  const monthIncome = monthlyTransactions
    .filter((transaction) => transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + transaction.amount.toNumber(), 0);
  const monthExpenses = monthlyTransactions
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + transaction.amount.toNumber(), 0);
  const monthNet = monthIncome - monthExpenses;
  const previousIncome = previousMonthTransactions.filter(t => t.type === "INCOME").reduce((sum, t) => sum + t.amount.toNumber(), 0);
  const previousExpenses = previousMonthTransactions.filter(t => t.type === "EXPENSE").reduce((sum, t) => sum + t.amount.toNumber(), 0);
  const monthComparison = (current: number, previous: number) => {
    if (!previous) return current ? "Belum ada data bulan lalu" : "Sama dengan bulan lalu";
    const change = ((current - previous) / previous) * 100;
    return `${change > 0 ? "+" : ""}${change.toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dari bulan lalu`;
  };
  const monthlyByCategory = new Map<string, number>();
  for (const transaction of monthlyTransactions) {
    if (transaction.type !== "EXPENSE") continue;
    monthlyByCategory.set(
      transaction.category,
      (monthlyByCategory.get(transaction.category) ?? 0) +
        transaction.amount.toNumber(),
    );
  }
  const chartData = [...monthlyByCategory]
    .map(([category, amount]) => ({ category, amount }))
    .sort((left, right) => right.amount - left.amount);
  const elapsedDays = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const budgetDisplay = budgets.map((budget) => {
    const categoryTransactions = monthlyTransactions.filter(transaction => transaction.category === budget.category && transaction.type === "EXPENSE");
    const spent = monthlyByCategory.get(budget.category) ?? 0;
    return {
      category: budget.category,
      amount: budget.amount.toNumber(),
      spent,
      projected: elapsedDays >= 5 && categoryTransactions.length >= 3 ? spent / elapsedDays * daysInMonth : null,
    };
  });
  const displayName =
    profile?.name ??
    authUser.user_metadata?.full_name ??
    authUser.email?.split("@")[0] ??
    "Pengguna";
  const avatarUrls = [
    ...new Set([
      ...getProfileAvatarUrls({ avatar_url: profile?.avatarUrl }),
      ...getProfileAvatarUrls(authUser.user_metadata),
    ]),
  ];
  const groupTransfers = await Promise.all(memberships.map(async ({ group }) => ({ group, transfers: await getGroupTransfers(group.id) })));
  const outstandingTransfers = groupTransfers.flatMap(({ group, transfers }) => transfers
    .filter(transfer => transfer.payerId === authUser.id || transfer.receiverId === authUser.id)
    .map(transfer => ({ ...transfer, groupId: group.id, groupName: group.name })));

  return (
    <FinancialPrivacy>
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-24 pt-4 sm:px-8 sm:pb-16 sm:pt-6">
      <header className="motion-in mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-3 py-3 shadow-sm sm:mb-7 sm:px-5">
        <Link className="flex min-w-0 items-center gap-2 sm:gap-2.5" href="/dashboard">
          <BrandLogo className="h-20 w-auto object-contain" />
          <span className="hidden text-[11px] text-zinc-500 sm:block">
          
          </span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
          {isAdmin && (
            <Link
              className="rounded-lg px-2 py-2 text-sm font-medium text-zinc-600 transition hover:bg-emerald-50 hover:text-emerald-800"
              href="/admin"
            >
              Admin
            </Link>
          )}
          <AccountBadge
            avatarUrls={avatarUrls}
            email={authUser.email ?? ""}
            name={displayName}
          />
          <SignOutButton />
        </div>
      </header>

      <section className="motion-in motion-delay-1 relative mb-6 overflow-hidden rounded-2xl bg-emerald-800 px-5 py-5 text-white sm:px-7 sm:py-6">
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-100">Ringkasan bulanan</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Ringkasan keuangan
            </h1>
            <p className="mt-1 text-sm text-emerald-50/90">{new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(now)} · Hai, {displayName}.</p>
          </div>
          <div className="flex w-fit flex-nowrap items-center gap-2 sm:gap-3">
            <FinancialPrivacyToggle className="shrink-0 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white" />
            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white">
              <CalendarDays size={16} />
              Hari ini, {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(now)}
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Aksi cepat" className="motion-in motion-delay-2 mb-5 flex flex-wrap gap-2">
        <a href="#catat-transaksi" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900"><Plus size={16} /> Tambah transaksi</a>
        <a href="#grup-patungan" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-emerald-300 hover:bg-emerald-50"><UsersRound size={16} /> Catat pengeluaran grup</a>
        <a href="#anggaran" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-emerald-300 hover:bg-emerald-50"><Wallet size={16} /> Atur anggaran</a>
      </section>

      <section className="motion-in motion-delay-2 mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <article className="motion-card flex min-h-36 flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-zinc-600">Pemasukan bulan ini</p><span className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><ArrowDownLeft size={17} /></span></div>
          <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-emerald-700"><FinancialAmount value={formatIDR(monthIncome)} /></p>
          <p className="mt-1 text-xs text-zinc-500">{monthComparison(monthIncome, previousIncome)}</p>
        </article>
        <article className="motion-card flex min-h-36 flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-zinc-600">Pengeluaran bulan ini</p><span className="rounded-lg bg-rose-50 p-2 text-rose-700"><ArrowUpRight size={17} /></span></div>
          <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-rose-700"><FinancialAmount value={formatIDR(monthExpenses)} /></p>
          <p className="mt-1 text-xs text-zinc-500">{monthComparison(monthExpenses, previousExpenses)}</p>
        </article>
        <article className="motion-card flex min-h-36 flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-zinc-600">Arus kas bersih bulan ini</p><span className={`rounded-lg p-2 ${monthNet >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}><Wallet size={17} /></span></div>
          <p className={`mt-4 text-2xl font-semibold tracking-tight tabular-nums ${monthNet >= 0 ? "text-emerald-700" : "text-rose-700"}`}><FinancialAmount value={formatIDR(monthNet)} /></p>
          <p className="mt-1 text-xs text-zinc-500">Pemasukan dikurangi pengeluaran · bukan saldo rekening</p>
        </article>
      </section>

      <section className="motion-in motion-delay-3 mb-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <CashflowChart entries={cashflowTransactions.map(transaction => ({ date: transaction.date.toISOString(), type: transaction.type, amount: transaction.amount.toNumber() }))} />
      </section>

      <section className="motion-in motion-delay-4 mb-6">
        <div id="anggaran"><PlanningTools
          budgets={budgetDisplay}
          goals={savingGoals.map((goal) => ({
            id: goal.id,
            name: goal.name,
            targetAmount: goal.targetAmount.toNumber(),
            savedAmount: goal.savedAmount.toNumber(),
            deadline: goal.deadline?.toISOString() ?? null,
          }))}
        /></div>
      </section>

      <section className="motion-in motion-delay-3 mb-6 grid gap-5 lg:grid-cols-12">
        <article className="motion-card rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:col-span-12">
          <div className="mb-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
              <span className="rounded-lg bg-rose-50 p-2 text-rose-700"><ChartNoAxesCombined size={17} /></span>
              Pengeluaran per kategori
            </h2>
            <p className="mt-2 text-sm text-zinc-500">Rincian pengeluaran bulan {new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "Asia/Jakarta" }).format(now)}.</p>
          </div>
          <div className="mx-auto w-full max-w-5xl"><ExpenseChart data={chartData} /></div>
        </article>
      </section>

      {reviewTransactions.length > 0 && <section className="motion-in motion-delay-4 mb-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="mb-3"><h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900"><span className="h-2 w-2 rounded-full bg-amber-500" />Transaksi untuk dirapikan</h2><p className="mt-1 text-sm text-zinc-500">Tambahkan catatan atau pilih kategori yang lebih spesifik.</p></div>
        <ul className="divide-y divide-zinc-100 sm:grid sm:grid-cols-2 sm:gap-x-6">
          {reviewTransactions.map(transaction => <li key={transaction.id} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0"><span className="block truncate text-sm font-medium text-zinc-800">{transaction.category} · {formatIDR(transaction.amount.toNumber())}</span><span className="text-xs text-zinc-500">{[!transaction.description ? "Catatan kosong" : null, transaction.category === "Lainnya" ? "Kategori umum" : null].filter(Boolean).join(" · ")} · {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(transaction.date)}</span></span>
            <Link href={`/dashboard?focus=${transaction.id}#transaction-${transaction.id}`} className="shrink-0 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-emerald-300 hover:bg-emerald-50">Buka transaksi</Link>
          </li>)}
        </ul>
      </section>}

      <section className="motion-in motion-delay-4 grid gap-5 lg:grid-cols-12">
        <article className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="mb-2 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Transaksi terbaru
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                {filteredTransactionCount > transactions.length
                  ? `Menampilkan ${transactions.length} dari ${filteredTransactionCount} hasil filter.`
                  : filteredTransactionCount !== transactionCount
                    ? `${filteredTransactionCount} hasil filter dari ${transactionCount} transaksi.`
                  : "Pantau dan kelola catatan transaksi pribadimu."}
              </p>
            </div>
            <span className="hidden rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-600 sm:inline">
              {transactionCount.toLocaleString("id-ID")} total
            </span>
          </div>
          <TransactionList
            categories={allCategories}
            filters={{ q: query, type, category, from, to }}
            page={page}
            pageSize={pageSize}
            total={filteredTransactionCount}
            transactions={transactions.map((transaction) => ({
              id: transaction.id,
              amount: transaction.amount.toNumber(),
              type: transaction.type,
              category: transaction.category,
              description: transaction.description,
              date: transaction.date.toISOString(),
            }))}
          />
        </article>

        <aside className="space-y-5 lg:col-span-5">
          <article className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
            <h2 className="mb-1 text-base font-semibold text-zinc-900">Transaksi berulang</h2>
            <p className="mb-4 text-sm text-zinc-500">Catat otomatis pemasukan atau tagihan bulanan.</p>
            <RecurringTransactionForm />
            {recurringRules.length > 0 && <ul className="mt-4 divide-y divide-zinc-100">{recurringRules.map(rule => {
              const days = Math.ceil((new Date(rule.nextRun).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
              return <li key={rule.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="min-w-0"><span className="block truncate font-medium text-zinc-800">{rule.description || rule.category} · {formatIDR(rule.amount.toNumber())}</span><span className="text-xs text-zinc-500">Berikutnya {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(rule.nextRun)}</span>{days <= 7 && <span className="ml-2 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">{days <= 0 ? "Segera" : `${days} hari lagi`}</span>}</span><form action={stopRecurringTransaction}><input type="hidden" name="id" value={rule.id} /><button className="shrink-0 rounded-lg border px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-50">Hentikan</button></form></li>;
            })}</ul>}
          </article>
          <article id="catat-transaksi" className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                  <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                    <Plus size={16} />
                  </span>
                  Catat transaksi
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Tambahkan pemasukan atau pengeluaran pribadimu.
                </p>
              </div>
            </div>
            <PersonalTransactionForm />
          </article>

          <article id="grup-patungan" className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
{/*  */}            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                  <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
                    <UsersRound size={16} />
                  </span>
                  Grup patungan
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Kelola pengeluaran bersama dengan mudah.
                </p>
              </div>
              <GroupForms />
            </div>
            {memberships.length > 0 ? (
              <>
              <div className="mb-3 rounded-xl border border-amber-100 bg-amber-50/60 p-3">
                <p className="text-xs font-semibold text-zinc-700">Belum lunas di semua grup</p>
                {outstandingTransfers.length ? <ul className="mt-2 divide-y divide-amber-100">
                  {outstandingTransfers.map((transfer, index) => <li key={`${transfer.groupId}-${transfer.payerId}-${transfer.receiverId}-${index}`} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="min-w-0"><span className="block truncate font-medium text-zinc-800">{transfer.payerId === authUser.id ? `Kamu berutang ke ${transfer.receiverName}` : `${transfer.payerName} berutang ke kamu`}</span><span className="text-zinc-500">{transfer.groupName}</span></span>
                    <span className="shrink-0 font-semibold tabular-nums text-zinc-800">{formatIDR(transfer.amountCents / 100)}</span>
                    <Link className="shrink-0 font-semibold text-emerald-800 hover:underline" href={`/groups/${transfer.groupId}`}>Buka</Link>
                  </li>)}
                </ul> : <p className="mt-1 text-xs text-zinc-500">Semua sudah lunas.</p>}
              </div>
              <ul className="divide-y divide-zinc-100">
                {memberships.map(({ group }) => (
                  <li
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-amber-50/50"
                    key={group.id}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 text-sm font-bold text-amber-800">
                        {group.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-900">
                          {group.name}
                        </p>
                        <p className="mt-1 truncate text-xs text-zinc-500">
                          {group.description || `${group._count.members} anggota`}
                        </p>
                        <p className="mt-1 text-[11px] text-zinc-400">
                          Kode: {group.inviteCode}
                        </p>
                      </div>
                    </div>
                    <Link
                      aria-label={`Buka grup ${group.name}`}
                      className="shrink-0 rounded-lg bg-zinc-100 p-2 text-zinc-600 transition hover:bg-amber-100 hover:text-amber-800"
                      href={`/groups/${group.id}`}
                    >
                      <ArrowUpRightFromSquare size={15} />
                    </Link>
                  </li>
                ))}
              </ul>
              </>
            ) : (
              <div className="rounded-xl bg-amber-50/70 px-4 py-5 text-center">
                <p className="text-sm font-medium text-zinc-700">
                  Belum ada grup patungan
                </p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">
                  Buat grup atau gabung menggunakan kode undangan untuk mulai
                  mencatat pengeluaran bersama.
                </p>
              </div>
            )}
          </article>
        </aside>
      </section>

      <section className="motion-in motion-delay-4 mt-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-zinc-900">Ringkasan aktivitas</h2>
        <div className="mt-3 grid gap-3 divide-y divide-zinc-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center justify-between py-2 sm:px-4 sm:first:pl-0"><span className="text-sm text-zinc-600">Semua transaksi</span><span className="font-semibold tabular-nums text-zinc-800">{transactionCount.toLocaleString("id-ID")}</span></div>
          <div className="flex items-center justify-between py-2 sm:px-4"><span className="text-sm text-zinc-600">Transaksi bulan ini</span><span className="font-semibold tabular-nums text-zinc-800">{monthlyTransactions.length.toLocaleString("id-ID")}</span></div>
          <div className="flex items-center justify-between py-2 sm:px-4 sm:last:pr-0"><span className="text-sm text-zinc-600">Grup patungan</span><span className="font-semibold tabular-nums text-zinc-800">{memberships.length.toLocaleString("id-ID")}</span></div>
        </div>
      </section>
    </main>
    </FinancialPrivacy>
  );
}

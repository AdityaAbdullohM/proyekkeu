import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowUpRightFromSquare,
  CalendarDays,
  ChartNoAxesCombined,
  Plus,
  Sparkles,
  UsersRound,
  Wallet,
} from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { ExpenseChart } from "@/components/expense-chart";
import {
  FinancialAmount,
  FinancialPrivacy,
  FinancialPrivacyToggle,
} from "@/components/financial-privacy";
import { GroupForms } from "@/components/group-forms";
import { PersonalTransactionForm } from "@/components/personal-transaction-form";
import { PlanningTools } from "@/components/planning-tools";
import { SignOutButton } from "@/components/sign-out-button";
import { TransactionList } from "@/components/transaction-list";
import { isAdminEmail } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { getProfileAvatarUrls } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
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
  const pageSize = 25;
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const authUser = await requireUser();
  const endDate = to ? new Date(`${to}T00:00:00.000Z`) : null;
  if (endDate) endDate.setUTCDate(endDate.getUTCDate() + 1);
  const transactionWhere: Prisma.PersonalTransactionWhereInput = {
    userId: authUser.id,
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
  const [
    profile,
    income,
    expenses,
    transactions,
    monthlyTransactions,
    transactionCount,
    filteredTransactionCount,
    memberships,
    budgets,
    savingGoals,
  ] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: authUser.id },
        select: { name: true, avatarUrl: true, role: true },
      }),
      prisma.personalTransaction.aggregate({
        where: { userId: authUser.id, type: "INCOME" },
        _sum: { amount: true },
      }),
      prisma.personalTransaction.aggregate({
        where: { userId: authUser.id, type: "EXPENSE" },
        _sum: { amount: true },
      }),
      prisma.personalTransaction.findMany({
        where: transactionWhere,
        orderBy: { date: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.personalTransaction.findMany({
        where: {
          userId: authUser.id,
          date: { gte: monthStart, lt: nextMonthStart },
        },
        select: { amount: true, category: true, type: true },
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
    ]);

  const isAdmin = isAdminEmail(authUser.email) || profile?.role === "ADMIN";

  const totalIncome = income._sum.amount?.toNumber() ?? 0;
  const totalExpenses = expenses._sum.amount?.toNumber() ?? 0;
  const monthIncome = monthlyTransactions
    .filter((transaction) => transaction.type === "INCOME")
    .reduce((sum, transaction) => sum + transaction.amount.toNumber(), 0);
  const monthExpenses = monthlyTransactions
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce((sum, transaction) => sum + transaction.amount.toNumber(), 0);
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
  const budgetDisplay = budgets.map((budget) => ({
    category: budget.category,
    amount: budget.amount.toNumber(),
    spent: monthlyByCategory.get(budget.category) ?? 0,
  }));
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

  return (
    <FinancialPrivacy>
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-24 pt-4 sm:px-8 sm:pb-16 sm:pt-6">
      <header className="motion-in mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white/80 px-3 py-3 shadow-card sm:mb-8 sm:px-5">
        <Link className="flex min-w-0 items-center gap-2 sm:gap-2.5" href="/dashboard">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-900/15">
            <Wallet size={18} />
          </span>
          <span>
            <span className="block text-sm font-bold tracking-tight text-zinc-900">
              RuangSaldo
            </span>
            <span className="hidden text-[11px] text-zinc-500 sm:block">
              Kelola uang lebih tenang
            </span>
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

      <section className="motion-in motion-delay-1 relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500 px-6 py-7 text-white shadow-lg shadow-emerald-900/10 sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[36px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-36 right-1/4 h-64 w-64 rounded-full bg-teal-300/10 blur-2xl" />
        <div className="absolute right-5 top-5 z-10 sm:right-6 sm:top-6">
          <FinancialPrivacyToggle />
        </div>
        <div className="relative flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
          <div>
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50 backdrop-blur">
              <Sparkles size={14} /> Ringkasan keuangan
            </span>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Halo, {displayName}!
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-emerald-50/90 sm:text-base">
              Semua catatan keuangan dan patunganmu, kini dalam satu tempat.
            </p>
          </div>
          <div className="flex w-fit items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white backdrop-blur">
            <CalendarDays size={16} />
            Hari ini,{" "}
            {new Intl.DateTimeFormat("id-ID", {
              dateStyle: "full",
              timeZone: "Asia/Jakarta",
            }).format(now)}
          </div>
        </div>
      </section>

      <section className="motion-in motion-delay-2 mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="motion-card relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 p-5 text-white shadow-lg shadow-indigo-900/10 xl:col-span-2">
          <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-indigo-100">
                Saldo tercatat
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
                <FinancialAmount value={formatIDR(totalIncome - totalExpenses)} />
              </p>
              <p className="mt-2 text-xs text-indigo-100">
                Akumulasi seluruh pemasukan dikurangi pengeluaran
              </p>
            </div>
            <span className="rounded-xl border border-white/15 bg-white/10 p-3">
              <Wallet size={20} />
            </span>
          </div>
        </article>

        <article className="motion-card rounded-2xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/80 p-5 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-zinc-600">Pemasukan bulan ini</p>
            <span className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
              <ArrowDownLeft size={18} />
            </span>
          </div>
          <p className="mt-5 text-2xl font-semibold tracking-tight tabular-nums text-emerald-700">
            <FinancialAmount value={formatIDR(monthIncome)} />
          </p>
          <p className="mt-1 text-xs text-zinc-500">Dana masuk bulan berjalan</p>
        </article>

        <article className="motion-card rounded-2xl border border-rose-100 bg-gradient-to-br from-white to-rose-50/80 p-5 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-zinc-600">
              Pengeluaran bulan ini
            </p>
            <span className="rounded-xl bg-rose-100 p-2.5 text-rose-700">
              <ArrowUpRight size={18} />
            </span>
          </div>
          <p className="mt-5 text-2xl font-semibold tracking-tight tabular-nums text-rose-700">
            <FinancialAmount value={formatIDR(monthExpenses)} />
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Dana keluar bulan berjalan
          </p>
        </article>
      </section>

      <section className="motion-in motion-delay-3 mb-6 grid gap-5 lg:grid-cols-12">
        <article className="motion-card rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-7">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                <span className="rounded-lg bg-violet-50 p-2 text-violet-700">
                  <ChartNoAxesCombined size={17} />
                </span>
                Pengeluaran per kategori
              </h2>
              <p className="mt-2 text-sm text-zinc-500">
                Rincian pengeluaran bulan{" "}
                {new Intl.DateTimeFormat("id-ID", { month: "long" }).format(now)}.
              </p>
            </div>
          </div>
          <ExpenseChart data={chartData} />
        </article>

        <article className="motion-card rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                <span className="rounded-lg bg-sky-50 p-2 text-sky-700">
                  <ArrowUpRightFromSquare size={16} />
                </span>
                Ringkasan aktivitas
              </h2>
              <p className="mt-2 text-sm text-zinc-500">
                Gambaran singkat penggunaan akunmu.
              </p>
            </div>
          </div>
          <div className="divide-y divide-zinc-100">
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-zinc-600">Semua transaksi</span>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-sm font-semibold tabular-nums text-sky-700">
                {transactionCount.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-zinc-600">Transaksi bulan ini</span>
              <span className="rounded-full bg-violet-50 px-3 py-1 text-sm font-semibold tabular-nums text-violet-700">
                {monthlyTransactions.length.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="flex items-center gap-2 text-sm text-zinc-600">
                <UsersRound size={15} /> Grup yang diikuti
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold tabular-nums text-amber-700">
                {memberships.length.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-zinc-600">Arus kas bulan ini</span>
              <span
                className={`text-sm font-semibold tabular-nums ${
                  monthIncome - monthExpenses >= 0
                    ? "text-emerald-700"
                    : "text-rose-700"
                }`}
              >
                <FinancialAmount value={formatIDR(monthIncome - monthExpenses)} />
              </span>
            </div>
          </div>
        </article>
      </section>

      <section className="motion-in motion-delay-4 mb-6">
        <PlanningTools
          budgets={budgetDisplay}
          goals={savingGoals.map((goal) => ({
            id: goal.id,
            name: goal.name,
            targetAmount: goal.targetAmount.toNumber(),
            savedAmount: goal.savedAmount.toNumber(),
            deadline: goal.deadline?.toISOString() ?? null,
          }))}
        />
      </section>

      <section className="motion-in motion-delay-4 grid gap-5 lg:grid-cols-12">
        <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-7">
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
          <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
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

          <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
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
    </main>
    </FinancialPrivacy>
  );
}

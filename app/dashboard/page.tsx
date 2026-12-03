import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowUpRightFromSquare,
  Plus,
  Wallet,
} from "lucide-react";
import { ExpenseChart } from "@/components/expense-chart";
import { GroupForms } from "@/components/group-forms";
import { PersonalTransactionForm } from "@/components/personal-transaction-form";
import { SignOutButton } from "@/components/sign-out-button";
import { TransactionList } from "@/components/transaction-list";
import { isAdminEmail } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const authUser = await requireUser();
  const isAdmin = isAdminEmail(authUser.email);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [profile, income, expenses, transactions, monthlyExpenses, memberships] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: authUser.id },
        select: { name: true },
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
        where: { userId: authUser.id },
        orderBy: { date: "desc" },
        take: 100,
      }),
      prisma.personalTransaction.findMany({
        where: {
          userId: authUser.id,
          type: "EXPENSE",
          date: { gte: monthStart, lt: nextMonthStart },
        },
        select: { amount: true, category: true },
      }),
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
    ]);

  const totalIncome = income._sum.amount?.toNumber() ?? 0;
  const totalExpenses = expenses._sum.amount?.toNumber() ?? 0;
  const monthlyByCategory = new Map<string, number>();
  for (const transaction of monthlyExpenses) {
    monthlyByCategory.set(
      transaction.category,
      (monthlyByCategory.get(transaction.category) ?? 0) +
        transaction.amount.toNumber(),
    );
  }
  const chartData = [...monthlyByCategory]
    .map(([category, amount]) => ({ category, amount }))
    .sort((left, right) => right.amount - left.amount);
  const displayName =
    profile?.name ??
    authUser.user_metadata?.full_name ??
    authUser.email?.split("@")[0] ??
    "Pengguna";

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 pb-16 pt-6 sm:px-8">
      <header className="mb-10 flex items-center justify-between border-b border-zinc-200 pb-5">
        <Link className="flex items-center gap-2.5" href="/dashboard">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <Wallet size={18} />
          </span>
          <span className="text-sm font-semibold tracking-tight text-zinc-900">
            RuangSaldo
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-zinc-500 sm:block">
            {displayName}
          </span>
          {isAdmin && (
            <Link
              className="text-sm font-medium text-zinc-600 hover:text-zinc-950"
              href="/admin"
            >
              Admin
            </Link>
          )}
          <SignOutButton />
        </div>
      </header>

      <section className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-zinc-500">
            Ringkasan keuangan
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
            Selamat datang, {displayName}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Pantau transaksi pribadi dan patunganmu.
          </p>
        </div>
        <p className="text-sm text-zinc-500">
          {new Intl.DateTimeFormat("id-ID", {
            month: "long",
            year: "numeric",
          }).format(now)}
        </p>
      </section>

      <section className="mb-6 grid gap-5 lg:grid-cols-12">
        <article className="rounded-xl border border-zinc-200 bg-white p-6 shadow-card sm:p-7 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-zinc-500">Saldo tercatat</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-zinc-950 sm:text-4xl">
                {formatIDR(totalIncome - totalExpenses)}
              </p>
            </div>
            <span className="rounded-lg border border-zinc-200 p-2.5 text-zinc-700">
              <Wallet size={18} />
            </span>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-zinc-100 pt-5">
            <div>
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <ArrowDownLeft className="text-emerald-600" size={14} />
                Pemasukan
              </p>
              <p className="mt-2 text-base font-semibold tabular-nums text-emerald-600">
                {formatIDR(totalIncome)}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <ArrowUpRight className="text-rose-600" size={14} />
                Pengeluaran
              </p>
              <p className="mt-2 text-base font-semibold tabular-nums text-rose-600">
                {formatIDR(totalExpenses)}
              </p>
            </div>
          </div>
        </article>

        <article className="rounded-xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
          <div className="mb-2 flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900">
                Pengeluaran per kategori
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Bulan {new Intl.DateTimeFormat("id-ID", { month: "long" }).format(now)}
              </p>
            </div>
          </div>
          <ExpenseChart data={chartData} />
        </article>
      </section>

      <section className="grid gap-5 lg:grid-cols-12">
        <article className="rounded-xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-7">
          <div className="mb-2 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Transaksi terbaru
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Pilih kategori untuk menyaring daftar.
              </p>
            </div>
            <span className="hidden rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-500 sm:inline">
              {transactions.length} terakhir
            </span>
          </div>
          <TransactionList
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
          <article className="rounded-xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Catat transaksi
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Pemasukan atau pengeluaran pribadi.
                </p>
              </div>
              <Plus className="text-zinc-500" size={18} />
            </div>
            <PersonalTransactionForm />
          </article>

          <article className="rounded-xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Grup patungan
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Pengeluaran bersama, tercatat rapi.
                </p>
              </div>
              <GroupForms />
            </div>
            {memberships.length > 0 ? (
              <ul className="divide-y divide-zinc-100">
                {memberships.map(({ group }) => (
                  <li
                    className="flex items-center justify-between gap-3 py-3"
                    key={group.id}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {group.name}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {group._count.members} anggota · {group.inviteCode}
                      </p>
                    </div>
                    <Link
                      aria-label={`Buka grup ${group.name}`}
                      className="rounded-md p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                      href={`/groups/${group.id}`}
                    >
                      <ArrowUpRightFromSquare size={15} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-zinc-100 py-4 text-sm text-zinc-500">
                Belum ada grup. Buat grup baru atau gabung dengan kode undangan.
              </p>
            )}
          </article>
        </aside>
      </section>
    </main>
  );
}

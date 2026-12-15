import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, CircleCheck, ReceiptText, UsersRound, Wallet } from "lucide-react";
import { AddGroupExpense } from "@/components/add-group-expense";
import { CopyInviteCode } from "@/components/copy-invite-code";
import { GroupExpenseList } from "@/components/group-expense-list";
import { SettleDebtForm } from "@/components/settle-debt-form";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/auth";
import { dateLabel, decimalToCents, formatIDR } from "@/lib/format";
import { getGroupTransfers } from "@/lib/groups";
import { prisma } from "@/lib/prisma";
import { createClient as createSupabaseClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const group = await prisma.group.findFirst({
    where: { id, members: { some: { userId: user.id } } },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { joinedAt: "asc" },
      },
      expenses: {
        include: {
          paidBy: { select: { id: true, name: true, email: true } },
          splits: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
        },
        orderBy: { date: "desc" },
      },
      settlements: {
        include: {
          payer: { select: { name: true, email: true } },
          receiver: { select: { name: true, email: true } },
        },
        orderBy: { date: "desc" },
        take: 8,
      },
    },
  });
  if (!group) notFound();

  const transfers = await getGroupTransfers(group.id);
  const memberOptions = group.members.map(({ user: member }) => ({
    id: member.id,
    label: member.name ?? member.email,
  }));
  const totalExpenseCents = group.expenses.reduce(
    (total, expense) => total + decimalToCents(expense.totalAmount),
    0,
  );
  const qrisExpenses = group.expenses.filter(
    (expense) => Boolean(expense.qrisImagePath),
  );
  const proofSplits = group.expenses.flatMap((expense) => expense.splits.filter((split) => Boolean(split.paymentProofPath)));
  const signedFileUrls = new Map<string, string>();
  if (qrisExpenses.length > 0 || proofSplits.length > 0) {
    const supabase = await createSupabaseClient();
    const signedImages = await Promise.all(
      [...qrisExpenses.map((expense) => ({ key: expense.id, path: expense.qrisImagePath! })),
        ...proofSplits.map((split) => ({ key: split.id, path: split.paymentProofPath! }))].map(async ({ key, path }) => {
        const { data, error } = await supabase.storage
          .from("group-payment-qr")
          .createSignedUrl(path, 3600);
        if (error) throw new Error(`Unable to sign group payment QR image: ${error.message}`);
        return [key, data.signedUrl] as const;
      }),
    );
    for (const [fileId, imageUrl] of signedImages) {
      signedFileUrls.set(fileId, imageUrl);
    }
  }

  const expenseRows = group.expenses.map((expense) => ({
    id: expense.id,
    title: expense.title,
    totalAmount: expense.totalAmount.toNumber(),
    date: expense.date.toISOString(),
    paidByName: expense.paidBy.name ?? expense.paidBy.email,
    paidById: expense.paidBy.id,
    splitType: expense.splitType,
    paymentMethod: expense.paymentMethod,
    bankName: expense.bankName,
    paymentAccountNumber: expense.paymentAccountNumber,
    qrisImageUrl: signedFileUrls.get(expense.id) ?? null,
    splits: expense.splits.map((split) => ({
      id: split.id,
      userId: split.user.id,
      userName: split.user.name ?? split.user.email,
      amountOwed: split.amountOwed.toNumber(),
      isSettled: split.isSettled,
      paymentPending: split.paymentPending,
      paymentProofUrl: signedFileUrls.get(split.id) ?? null,
    })),
  }));

  return (
      <main className="dashboard-enter mx-auto min-h-screen max-w-6xl px-4 pb-24 pt-4 sm:px-8 sm:pt-6">
      <header className="motion-in mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/75 px-4 py-3 shadow-sm backdrop-blur-xl sm:px-5">
        <Link
          className="inline-flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-950"
          href="/dashboard"
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <SignOutButton />
      </header>

      <section id="ringkasan" className="motion-in motion-delay-1 relative mb-5 scroll-mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#123d34] via-[#16483b] to-[#243c62] px-5 py-6 text-white shadow-[0_20px_55px_-35px_rgba(18,61,52,.8)] sm:px-7 sm:py-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full bg-teal-300/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[-8rem] right-1/3 h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300">
              Grup patungan <span className="ml-1 text-emerald-500">/</span>
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {group.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-100/75">
              {group.description || "Pengeluaran bersama dan pembagian saldo anggota."}
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-emerald-50/90">
              <span className="inline-flex items-center gap-2">
                <UsersRound className="text-emerald-300" size={15} /> {group.members.length} anggota
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.08] px-3 py-2.5 shadow-sm backdrop-blur-sm">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-200/70">
                Kode undangan
              </p>
              <p className="font-mono text-sm font-semibold tracking-widest text-white">
                {group.inviteCode}
              </p>
            </div>
            <CopyInviteCode code={group.inviteCode} />
          </div>
        </div>
      </section>

      <section className="motion-in motion-delay-2 mb-5 grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-emerald-800">Total pengeluaran</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-emerald-700 shadow-sm"><Wallet size={17} /></span></div><p className="mt-3 break-words text-xl font-semibold tracking-tight tabular-nums text-zinc-900">{formatIDR(totalExpenseCents / 100)}</p></article>
        <article className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-indigo-800">Anggota</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-indigo-700 shadow-sm"><UsersRound size={17} /></span></div><p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">{group.members.length}</p></article>
        <article className="rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-orange-800">Transfer tertunda</p><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-orange-700 shadow-sm"><ArrowUpRight size={17} /></span></div><p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">{transfers.length}</p></article>
      </section>

      <section id="utang" className="motion-in motion-delay-2 mb-5 scroll-mt-6 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] sm:p-6">
        <article>
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-100 text-orange-700"><ArrowUpRight size={16} /></span>
              Penyelesaian utang
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Transfer yang menyeimbangkan saldo grup.
            </p>
          </div>
          {transfers.length > 0 ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {transfers.map((transfer) => {
                const isPayer = transfer.payerId === user.id;
                return (
                  <li
                    className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 transition hover:bg-orange-50/40 sm:p-4"
                    key={`${transfer.payerId}-${transfer.receiverId}`}
                  >
                    <p className="text-sm font-medium leading-6 text-zinc-800">
                      {isPayer ? "Anda" : transfer.payerName} bayar{" "}
                      <span className="tabular-nums text-rose-600">
                        {formatIDR(transfer.amountCents / 100)}
                      </span>{" "}
                      ke {transfer.receiverName}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <span className="text-xs text-zinc-500">
                        {isPayer ? "Utang Anda" : "Rincian pembayaran"}
                      </span>
                      {isPayer && (
                        <SettleDebtForm
                          amountCents={transfer.amountCents}
                          groupId={group.id}
                          receiverId={transfer.receiverId}
                          receiverName={transfer.receiverName}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-4 text-sm text-emerald-800"><CircleCheck className="shrink-0" size={18} />
              {group.expenses.length === 0
                ? "Belum ada pengeluaran grup, jadi belum ada saldo yang perlu diselesaikan."
                : "Tidak ada utang tersisa dari pembagian pengeluaran saat ini."}
            </p>
          )}
        </article>

      </section>

      <section id="pengeluaran" className="motion-in motion-delay-2 mb-5 scroll-mt-6 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] sm:p-6">
        <article>
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-100 text-violet-700"><ReceiptText size={16} /></span>
                Pengeluaran grup
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Buka tiap catatan untuk melihat pembagian.
              </p>
            </div>
            <AddGroupExpense groupId={group.id} members={memberOptions} />
          </div>
          <GroupExpenseList expenses={expenseRows} currentUserId={user.id} />
        </article>
      </section>

      <section className="motion-in motion-delay-3 grid items-start gap-5 lg:grid-cols-2">
        <article id="anggota" className="motion-card scroll-mt-6 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] transition sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-zinc-900">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-100 text-indigo-700"><UsersRound size={16} /></span>
            Anggota grup
          </h2>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {group.members.map(({ user: member, role }) => (
              <li
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 bg-zinc-50/70 px-3 py-3"
                key={member.id}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-100 to-violet-100 text-xs font-semibold uppercase text-indigo-800">{(member.name ?? member.email).slice(0, 1)}</span>
                  <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-zinc-800">
                    {member.name ?? member.email}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    {role === "ADMIN" ? "Admin" : "Anggota"}
                  </span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </article>

        <article id="riwayat" className="motion-card scroll-mt-6 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] transition sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-100 text-cyan-700"><CalendarDays size={16} /></span>
            <h2 className="text-base font-semibold text-zinc-900">
              Pelunasan terbaru
            </h2>
          </div>
          {group.settlements.length > 0 ? (
            <ul className="divide-y divide-zinc-100">
              {group.settlements.map((settlement) => (
                <li
                  className="flex items-start justify-between gap-3 rounded-xl border border-zinc-100 bg-zinc-50/70 p-3 text-sm"
                  key={settlement.id}
                >
                  <span className="min-w-0 text-zinc-600">
                    <span className="block">
                      {settlement.payer.name ?? settlement.payer.email} membayar{" "}
                      {settlement.receiver.name ?? settlement.receiver.email}
                    </span>
                    <span className="mt-1 block text-xs text-zinc-400">
                      {dateLabel(settlement.date)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 font-semibold tabular-nums text-emerald-700">
                    {formatIDR(settlement.amount.toNumber())}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-cyan-200 bg-cyan-50/40 px-4 py-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-cyan-700"><CalendarDays size={16} /></span><div><p className="text-sm font-medium text-zinc-700">Belum ada pelunasan</p><p className="mt-0.5 text-xs text-zinc-500">Riwayat pembayaran yang sudah dicatat akan muncul di sini.</p></div></div>
          )}
        </article>
      </section>
    </main>
  );
}

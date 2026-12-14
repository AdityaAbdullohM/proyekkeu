import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, UsersRound } from "lucide-react";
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
      <main className="mx-auto min-h-screen max-w-6xl px-5 pb-16 pt-6 sm:px-8">
      <header className="motion-in mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white/90 px-4 py-3 shadow-card backdrop-blur sm:px-5">
        <Link
          className="inline-flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-950"
          href="/dashboard"
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <SignOutButton />
      </header>

      <section className="motion-in motion-delay-1 relative mb-7 overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 via-white to-cyan-50 p-6 shadow-card sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full bg-teal-200/30 blur-3xl" />
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">
              Ruang bersama
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
              {group.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
              {group.description || "Pengeluaran, pembagian, dan saldo anggota dalam satu tempat."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-sm text-zinc-700">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/80 px-3 py-1.5 shadow-sm">
                <UsersRound className="text-violet-600" size={15} /> {group.members.length} anggota
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-100 bg-white/80 px-3 py-1.5 shadow-sm tabular-nums">
                <span className="h-2 w-2 rounded-full bg-cyan-500" />
                {formatIDR(totalExpenseCents / 100)} total pengeluaran
              </span>
            </div>
          </div>
          <div className="motion-card flex items-center gap-3 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2.5 shadow-sm transition hover:-translate-y-0.5">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                Kode undangan
              </p>
              <p className="font-mono text-sm font-semibold tracking-widest text-zinc-900">
                {group.inviteCode}
              </p>
            </div>
            <CopyInviteCode code={group.inviteCode} />
          </div>
        </div>
      </section>

      <section className="motion-in motion-delay-2 mb-7 grid gap-3 sm:grid-cols-3">
        <article className="motion-card rounded-2xl border border-cyan-200/70 bg-cyan-50/70 p-4 shadow-sm transition sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-800">Total pengeluaran</p>
          <p className="mt-2 text-xl font-semibold tracking-tight text-zinc-900 tabular-nums">{formatIDR(totalExpenseCents / 100)}</p>
          <p className="mt-1 text-xs text-cyan-900/70">Dari semua catatan grup</p>
        </article>
        <article className="motion-card rounded-2xl border border-violet-200/70 bg-violet-50/70 p-4 shadow-sm transition sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-800">Anggota</p>
          <p className="mt-2 text-xl font-semibold tracking-tight text-zinc-900 tabular-nums">{group.members.length} orang</p>
          <p className="mt-1 text-xs text-violet-900/70">Berbagi catatan di grup ini</p>
        </article>
        <article className="motion-card rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4 shadow-sm transition sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">Pembayaran tertunda</p>
          <p className="mt-2 text-xl font-semibold tracking-tight text-zinc-900 tabular-nums">{transfers.length} transfer</p>
          <p className="mt-1 text-xs text-rose-900/70">{transfers.length ? "Bisa dibayar penuh atau sebagian" : group.expenses.length ? "Tidak ada utang tersisa dari pembagian saat ini" : "Belum ada pengeluaran untuk dihitung"}</p>
        </article>
      </section>

      <section className="motion-in motion-delay-2 mb-7 grid gap-5 lg:grid-cols-12">
        <article className="motion-card rounded-2xl border border-rose-200/70 bg-white p-5 shadow-card transition sm:p-6 lg:col-span-5">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-rose-100 text-rose-700">↗</span>
              Penyelesaian utang
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Transfer yang menyeimbangkan saldo grup.
            </p>
          </div>
          {transfers.length > 0 ? (
            <ul className="divide-y divide-zinc-100">
              {transfers.map((transfer) => {
                const isPayer = transfer.payerId === user.id;
                return (
                  <li
                    className="py-4"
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
            <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {group.expenses.length === 0
                ? "Belum ada pengeluaran grup, jadi belum ada saldo yang perlu diselesaikan."
                : "Tidak ada utang tersisa dari pembagian pengeluaran saat ini."}
            </p>
          )}
        </article>

        <article className="motion-card rounded-2xl border border-cyan-200/70 bg-white p-5 shadow-card transition sm:p-6 lg:col-span-7">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-cyan-100 text-cyan-800">Rp</span>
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

      <section className="motion-in motion-delay-3 grid gap-5 lg:grid-cols-12">
        <article className="motion-card rounded-2xl border border-violet-200/70 bg-white p-5 shadow-card transition sm:p-6 lg:col-span-7">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-zinc-900">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-700"><UsersRound size={16} /></span>
            Anggota grup
          </h2>
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {group.members.map(({ user: member, role }) => (
              <li
                className="flex items-center justify-between gap-3 border-t border-zinc-100 py-3"
                key={member.id}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-zinc-800">
                    {member.name ?? member.email}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    {role === "ADMIN" ? "Admin" : "Anggota"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </article>

        <article className="motion-card rounded-2xl border border-amber-200/70 bg-white p-5 shadow-card transition sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="text-amber-600" size={16} />
            <h2 className="text-base font-semibold text-zinc-900">
              Pelunasan terbaru
            </h2>
          </div>
          {group.settlements.length > 0 ? (
            <ul className="divide-y divide-zinc-100">
              {group.settlements.map((settlement) => (
                <li
                  className="flex items-start justify-between gap-3 py-3 text-sm"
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
                  <span className="shrink-0 font-medium tabular-nums text-emerald-600">
                    {formatIDR(settlement.amount.toNumber())}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t border-zinc-100 py-4 text-sm text-zinc-500">
              Belum ada pembayaran yang dicatat.
            </p>
          )}
        </article>
      </section>
    </main>
  );
}

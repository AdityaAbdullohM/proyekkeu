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
  const qrisImageUrls = new Map<string, string>();
  if (qrisExpenses.length > 0) {
    const supabase = await createSupabaseClient();
    const signedImages = await Promise.all(
      qrisExpenses.map(async (expense) => {
        const imagePath = expense.qrisImagePath;
        if (!imagePath) {
          return [expense.id, null] as const;
        }
        const { data, error } = await supabase.storage
          .from("group-payment-qr")
          .createSignedUrl(imagePath, 3600);
        if (error) throw new Error(`Unable to sign group payment QR image: ${error.message}`);
        return [expense.id, data.signedUrl] as const;
      }),
    );
    for (const [expenseId, imageUrl] of signedImages) {
      if (imageUrl) qrisImageUrls.set(expenseId, imageUrl);
    }
  }

  const expenseRows = group.expenses.map((expense) => ({
    id: expense.id,
    title: expense.title,
    totalAmount: expense.totalAmount.toNumber(),
    date: expense.date.toISOString(),
    paidByName: expense.paidBy.name ?? expense.paidBy.email,
    splitType: expense.splitType,
    paymentMethod: expense.paymentMethod,
    paymentAccountNumber: expense.paymentAccountNumber,
    qrisImageUrl: qrisImageUrls.get(expense.id) ?? null,
    splits: expense.splits.map((split) => ({
      id: split.id,
      userName: split.user.name ?? split.user.email,
      amountOwed: split.amountOwed.toNumber(),
    })),
  }));

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 pb-16 pt-6 sm:px-8">
      <header className="motion-in mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white/85 px-4 py-3 shadow-card backdrop-blur sm:px-5">
        <Link
          className="inline-flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-950"
          href="/dashboard"
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <SignOutButton />
      </header>

      <section className="motion-in motion-delay-1 mb-7 rounded-3xl border border-emerald-100 bg-gradient-to-br from-white/95 to-emerald-50/70 p-6 shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-zinc-500">
              Grup patungan
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
              {group.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-500">
              {group.description || "Lihat pengeluaran bersama dan selesaikan saldo antaranggota."}
            </p>
            <div className="mt-4 flex flex-wrap gap-5 text-sm text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <UsersRound size={15} /> {group.members.length} anggota
              </span>
              <span className="tabular-nums">
                {formatIDR(totalExpenseCents / 100)} total pengeluaran
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-white/90 px-3 py-2.5 shadow-sm">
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

      <section className="mb-7 grid gap-5 lg:grid-cols-12">
        <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-zinc-900">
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
              Saldo grup sudah seimbang. Tidak ada utang yang perlu dibayar.
            </p>
          )}
        </article>

        <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-7">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                Pengeluaran grup
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Buka tiap catatan untuk melihat pembagian.
              </p>
            </div>
            <AddGroupExpense groupId={group.id} members={memberOptions} />
          </div>
          <GroupExpenseList expenses={expenseRows} />
        </article>
      </section>

      <section className="grid gap-5 lg:grid-cols-12">
        <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-7">
          <h2 className="mb-4 text-base font-semibold text-zinc-900">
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

        <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="text-zinc-500" size={16} />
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

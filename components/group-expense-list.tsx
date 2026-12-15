"use client";

import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { confirmSplitPayment } from "@/app/actions/group";
import { SplitPaymentProofForm } from "@/components/split-payment-proof-form";
import { ManageGroupExpense } from "@/components/manage-group-expense";
import { useConfirmationSubmit } from "@/components/confirmation-submit";
import { dateLabel, formatIDR } from "@/lib/format";
import { GROUP_PAYMENT_METHODS, type GroupPaymentMethod } from "@/lib/group-payment-methods";

export type ExpenseRow = {
  id: string;
  title: string;
  totalAmount: number;
  date: string;
  paidByName: string;
  paidById: string;
  splitType: "EQUAL" | "EXACT";
  paymentMethod: GroupPaymentMethod;
  bankName: string | null;
  paymentAccountNumber: string | null;
  qrisImageUrl: string | null;
  splits: Array<{
    id: string;
    userId: string;
    userName: string;
    amountOwed: number;
    isSettled: boolean;
    paymentPending: boolean;
    paymentProofUrl: string | null;
  }>;
};

function ConfirmSplitPaymentButton({ splitId, amountLabel, payerName }: { splitId: string; amountLabel: string; payerName: string }) {
  const confirm = useConfirmationSubmit({
    title: "Konfirmasi pembayaran diterima?",
    text: `Tandai pembayaran ${amountLabel} dari ${payerName} sebagai diterima?`,
    confirmButtonText: "Ya, konfirmasi",
  });
  return (
    <form action={confirmSplitPayment} onSubmit={confirm}>
      <input name="splitId" type="hidden" value={splitId} />
      <button className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-amber-600 hover:to-orange-600" type="submit">Konfirmasi diterima</button>
    </form>
  );
}

function ExpenseItem({ expense, currentUserId }: { expense: ExpenseRow; currentUserId: string }) {
  const [expanded, setExpanded] = useState(false);
  const fullyPaid = expense.splits.length > 0 && expense.splits.every((split) => split.isSettled || split.userId === expense.paidById);

  return (
    <li className="group/expense border-b border-zinc-100 last:border-b-0">
      <div className="flex items-center gap-2">
      <button
        aria-expanded={expanded}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl px-3 py-4 text-left transition-colors hover:bg-violet-50/50 focus-visible:bg-violet-50/50"
        onClick={() => setExpanded(!expanded)}
        type="button"
      >
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-zinc-900">{expense.title}</span>
          <span className="mt-1 block truncate text-xs text-zinc-500">
            {expense.paidByName} · {dateLabel(new Date(expense.date))} · {GROUP_PAYMENT_METHODS[expense.paymentMethod]}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className={`rounded-lg px-2.5 py-1.5 text-sm font-semibold tabular-nums ${fullyPaid ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"}`}>{formatIDR(expense.totalAmount)}</span>
          {expanded ? <ChevronUp aria-hidden="true" className="text-zinc-400" size={16} /> : <ChevronDown aria-hidden="true" className="text-zinc-400" size={16} />}
        </span>
      </button>
      {expense.paidById === currentUserId && <ManageGroupExpense expense={{ id: expense.id, title: expense.title, totalAmount: expense.totalAmount, date: expense.date, bankName: expense.bankName, isBankTransfer: expense.paymentMethod === "BANK_TRANSFER" }} />}
      </div>
      {expanded && (
        <div className="expense-details mb-4 ml-3 rounded-xl border-l-2 border-violet-300 bg-violet-50/30 py-3 pl-4 pr-3">
          <p className="mb-3 text-xs text-zinc-500">Pembagian {expense.splitType === "EQUAL" ? "rata" : "nominal khusus"}</p>
          {expense.paymentAccountNumber && (
            <p className="mb-3 text-sm text-zinc-700">
              {expense.paymentMethod === "BANK_TRANSFER"
                ? `Rekening${expense.bankName ? ` ${expense.bankName}` : ""}`
                : "Nomor e-wallet"}
              : <span className="font-medium">{expense.paymentAccountNumber}</span>
            </p>
          )}
          {expense.qrisImageUrl && (
            <div className="mb-3">
              <p className="mb-2 text-xs text-zinc-500">Kode QRIS</p>
              <a
                href={expense.qrisImageUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Image
                  alt={`Kode QRIS untuk ${expense.title}`}
                  className="h-auto max-h-56 w-auto rounded-lg border border-zinc-200"
                  height={224}
                  src={expense.qrisImageUrl}
                  unoptimized
                  width={224}
                />
              </a>
            </div>
          )}
          <ul className="space-y-2">
            {expense.splits.map((split) => (
              <li className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-2 py-3 text-sm first:border-0" key={split.id}>
                <span className="min-w-0 flex-1 truncate text-zinc-700">{split.userName}{split.userId === currentUserId ? " (Anda)" : ""}</span>
                <span className="shrink-0 tabular-nums text-zinc-900">{formatIDR(split.amountOwed)}</span>
                {split.userId === expense.paidById ? (
                  <span className="text-xs font-medium text-emerald-700">Lunas · dibayar pembuat</span>
                ) : split.isSettled ? (
                  <span className="text-xs font-medium text-emerald-700">Lunas</span>
                ) : split.paymentPending ? (
                  expense.paidById === currentUserId ? (
                    <span className="flex items-center gap-2">
                      {split.paymentProofUrl && <a className="text-xs font-semibold text-cyan-800 underline underline-offset-2" href={split.paymentProofUrl} rel="noreferrer" target="_blank">Periksa bukti</a>}
                      <ConfirmSplitPaymentButton amountLabel={formatIDR(split.amountOwed)} payerName={split.userName} splitId={split.id} />
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      {split.paymentProofUrl && <a className="text-xs font-semibold text-cyan-800 underline underline-offset-2" href={split.paymentProofUrl} rel="noreferrer" target="_blank">Lihat bukti</a>}
                      <span className="text-xs font-medium text-amber-700">Menunggu konfirmasi</span>
                    </span>
                  )
                ) : split.userId === currentUserId && split.userId !== expense.paidById ? (
                  <SplitPaymentProofForm amountLabel={formatIDR(split.amountOwed)} splitId={split.id} />
                ) : (
                  <span className="text-xs font-medium text-rose-700">Belum dibayar</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

export function GroupExpenseList({ expenses, currentUserId }: { expenses: ExpenseRow[]; currentUserId: string }) {
  if (!expenses.length) {
    return <div className="flex flex-col items-center rounded-2xl border border-dashed border-violet-200 bg-gradient-to-br from-violet-50/60 to-white px-5 py-8 text-center"><span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-100 text-violet-700"><ChevronDown size={18} /></span><p className="mt-3 text-sm font-semibold text-zinc-700">Belum ada pengeluaran</p><p className="mt-1 text-xs text-zinc-500">Catat pengeluaran pertama grup ini untuk mulai membagi biaya.</p></div>;
  }

  return <ul>{expenses.map((expense) => <ExpenseItem currentUserId={currentUserId} expense={expense} key={expense.id} />)}</ul>;
}

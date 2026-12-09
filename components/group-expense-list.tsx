"use client";

import Image from "next/image";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { dateLabel, formatIDR } from "@/lib/format";
import { GROUP_PAYMENT_METHODS, type GroupPaymentMethod } from "@/lib/group-payment-methods";

export type ExpenseRow = {
  id: string;
  title: string;
  totalAmount: number;
  date: string;
  paidByName: string;
  splitType: "EQUAL" | "EXACT";
  paymentMethod: GroupPaymentMethod;
  paymentAccountNumber: string | null;
  qrisImageUrl: string | null;
  splits: Array<{
    id: string;
    userName: string;
    amountOwed: number;
  }>;
};

function ExpenseItem({ expense }: { expense: ExpenseRow }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <li className="border-b border-zinc-100 last:border-b-0">
      <button
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 py-4 text-left"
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
          <span className="text-sm font-semibold tabular-nums text-rose-600">{formatIDR(expense.totalAmount)}</span>
          {expanded ? <ChevronUp aria-hidden="true" className="text-zinc-400" size={16} /> : <ChevronDown aria-hidden="true" className="text-zinc-400" size={16} />}
        </span>
      </button>
      {expanded && (
        <div className="mb-4 border-l-2 border-zinc-200 pl-4">
          <p className="mb-2 text-xs text-zinc-500">Pembagian {expense.splitType === "EQUAL" ? "rata" : "nominal khusus"}</p>
          {expense.paymentAccountNumber && (
            <p className="mb-3 text-sm text-zinc-700">
              {expense.paymentMethod === "BANK_TRANSFER"
                ? "Nomor rekening"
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
              <li className="flex items-center justify-between gap-4 text-sm" key={split.id}>
                <span className="truncate text-zinc-600">{split.userName}</span>
                <span className="shrink-0 tabular-nums text-zinc-900">{formatIDR(split.amountOwed)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

export function GroupExpenseList({ expenses }: { expenses: ExpenseRow[] }) {
  if (!expenses.length) {
    return <p className="py-10 text-center text-sm text-zinc-500">Belum ada pengeluaran. Catat pengeluaran pertama grup ini.</p>;
  }

  return <ul>{expenses.map((expense) => <ExpenseItem expense={expense} key={expense.id} />)}</ul>;
}

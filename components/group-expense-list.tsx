"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { dateLabel, formatIDR } from "@/lib/format";

export type ExpenseRow = {
  id: string;
  title: string;
  totalAmount: number;
  date: string;
  paidByName: string;
  splitType: "EQUAL" | "EXACT";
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
          <span className="block truncate text-sm font-medium text-zinc-900">
            {expense.title}
          </span>
          <span className="mt-1 block text-xs text-zinc-500">
            {expense.paidByName} · {dateLabel(new Date(expense.date))}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="text-sm font-semibold tabular-nums text-rose-600">
            {formatIDR(expense.totalAmount)}
          </span>
          {expanded ? (
            <ChevronUp aria-hidden="true" className="text-zinc-400" size={16} />
          ) : (
            <ChevronDown aria-hidden="true" className="text-zinc-400" size={16} />
          )}
        </span>
      </button>
      {expanded && (
        <div className="mb-4 border-l-2 border-zinc-200 pl-4">
          <p className="mb-2 text-xs text-zinc-500">
            Pembagian {expense.splitType === "EQUAL" ? "rata" : "nominal khusus"}
          </p>
          <ul className="space-y-2">
            {expense.splits.map((split) => (
              <li
                className="flex items-center justify-between gap-4 text-sm"
                key={split.id}
              >
                <span className="truncate text-zinc-600">{split.userName}</span>
                <span className="shrink-0 tabular-nums text-zinc-900">
                  {formatIDR(split.amountOwed)}
                </span>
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
    return (
      <p className="py-10 text-center text-sm text-zinc-500">
        Belum ada pengeluaran. Catat pengeluaran pertama grup ini.
      </p>
    );
  }

  return (
    <ul>
      {expenses.map((expense) => (
        <ExpenseItem expense={expense} key={expense.id} />
      ))}
    </ul>
  );
}

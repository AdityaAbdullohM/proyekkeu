"use client";

import { useState } from "react";
import { useActionState } from "react";
import { ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import {
  deletePersonalTransaction,
  updatePersonalTransaction,
} from "@/app/actions/personal";
import { AmountInput } from "@/components/amount-input";
import { ActionFeedback } from "@/components/action-feedback";
import { initialActionState } from "@/lib/action-state";
import { dateLabel, rupiah } from "@/lib/format";

type Transaction = {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  category: string;
  description: string | null;
  date: string;
};

function EditableTransaction({ transaction }: { transaction: Transaction }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    updatePersonalTransaction,
    initialActionState,
  );
  return (
    <li className="py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
              transaction.type === "INCOME"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-rose-50 text-rose-600"
            }`}
          >
            {transaction.type === "INCOME" ? "+" : "−"}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{transaction.category}</p>
            <p className="truncate text-xs text-slate-400">
              {transaction.description || "Tanpa catatan"} · {dateLabel(new Date(transaction.date))}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`text-sm font-semibold ${
              transaction.type === "INCOME" ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {transaction.type === "INCOME" ? "+" : "−"}
            <span className="tabular-nums">{rupiah(transaction.amount)}</span>
          </span>
          <button
            aria-label="Ubah transaksi"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink"
            onClick={() => setOpen(!open)}
            type="button"
          >
            {open ? <ChevronUp size={16} /> : <Pencil size={16} />}
          </button>
          <form action={deletePersonalTransaction}>
            <input name="id" type="hidden" value={transaction.id} />
            <button
              aria-label="Hapus transaksi"
              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              type="submit"
            >
              <Trash2 size={16} />
            </button>
          </form>
        </div>
      </div>
      {open && (
        <form action={action} className="mt-4 grid gap-3 rounded-xl bg-canvas p-4 sm:grid-cols-2">
          <input name="id" type="hidden" value={transaction.id} />
          <label className="text-xs font-semibold text-slate-500">
            Jenis
            <select
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-ink"
              defaultValue={transaction.type}
              name="type"
            >
              <option value="EXPENSE">Pengeluaran</option>
              <option value="INCOME">Pemasukan</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Nominal (Rp)
            <AmountInput
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-right text-sm tabular-nums text-ink"
              defaultValue={transaction.amount}
              min={1}
              name="amount"
              required
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Kategori
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-ink"
              defaultValue={transaction.category}
              maxLength={60}
              name="category"
              required
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Tanggal
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-ink"
              defaultValue={new Date(transaction.date).toISOString().slice(0, 10)}
              name="date"
              required
              type="date"
            />
          </label>
          <label className="text-xs font-semibold text-slate-500 sm:col-span-2">
            Catatan
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm text-ink"
              defaultValue={transaction.description ?? ""}
              maxLength={240}
              name="description"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              className="rounded-lg bg-forest px-3 py-2 text-sm font-semibold text-white"
              disabled={pending}
              type="submit"
            >
              {pending ? "Menyimpan..." : "Simpan perubahan"}
            </button>
            <ActionFeedback state={state} />
          </div>
        </form>
      )}
    </li>
  );
}

export function TransactionList({ transactions }: { transactions: Transaction[] }) {
  const [showAll, setShowAll] = useState(false);
  const [category, setCategory] = useState("ALL");
  const categories = [...new Set(transactions.map(({ category }) => category))].sort();
  const filtered =
    category === "ALL"
      ? transactions
      : transactions.filter((transaction) => transaction.category === category);
  const visible = showAll ? filtered : filtered.slice(0, 6);

  if (!transactions.length) {
    return (
      <p className="py-10 text-center text-sm text-slate-400">
        Belum ada transaksi. Tambahkan transaksi pertamamu.
      </p>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 py-3">
        <p className="text-xs text-zinc-500">
          {filtered.length} transaksi{category !== "ALL" ? ` · ${category}` : ""}
        </p>
        <label className="flex items-center gap-2 text-xs text-zinc-500">
          Kategori
          <select
            className="max-w-40 rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-800"
            onChange={(event) => {
              setCategory(event.target.value);
              setShowAll(false);
            }}
            value={category}
          >
            <option value="ALL">Semua</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ul className="divide-y divide-slate-100">
        {visible.length ? (
          visible.map((transaction) => (
            <EditableTransaction key={transaction.id} transaction={transaction} />
          ))
        ) : (
          <li className="py-8 text-center text-sm text-zinc-500">
            Tidak ada transaksi pada kategori ini.
          </li>
        )}
      </ul>
      {filtered.length > 6 && (
        <button
          className="mt-1 flex w-full items-center justify-center gap-1 border-t border-slate-100 py-3 text-sm font-semibold text-forest"
          onClick={() => setShowAll(!showAll)}
          type="button"
        >
          {showAll ? "Tampilkan lebih sedikit" : "Lihat semua transaksi"}
          {showAll ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Pencil, Trash2, X } from "lucide-react";
import Swal from "sweetalert2";
import {
  deletePersonalTransaction,
  updatePersonalTransaction,
} from "@/app/actions/personal";
import { AmountInput } from "@/components/amount-input";
import { ActionFeedback } from "@/components/action-feedback";
import { useConfirmationSubmit } from "@/components/confirmation-submit";
import { Modal } from "@/components/modal";
import { initialActionState } from "@/lib/action-state";
import { dateLabel, rupiah } from "@/lib/format";
import { categoriesByType } from "@/lib/transaction-categories";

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
  const [transactionType, setTransactionType] = useState<"INCOME" | "EXPENSE">(
    transaction.type,
  );
  const [state, action, pending] = useActionState(
    updatePersonalTransaction,
    initialActionState,
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    deletePersonalTransaction,
    initialActionState,
  );
  const router = useRouter();
  const handledDeleteMessage = useRef<string | null>(null);
  const confirmDelete = useConfirmationSubmit({
    title: "Hapus transaksi?",
    text: `Transaksi "${transaction.category}" akan dihapus permanen.`,
    confirmButtonText: "Ya, hapus",
  });

  useEffect(() => {
    const message = deleteState.success ?? deleteState.error;
    if (!message || handledDeleteMessage.current === message) return;
    handledDeleteMessage.current = message;

    if (deleteState.success) {
      void Swal.fire({
        title: "Transaksi dihapus",
        text: deleteState.success,
        icon: "success",
        confirmButtonText: "Oke",
        confirmButtonColor: "#059669",
      }).then(() => router.refresh());
      return;
    }

    void Swal.fire({
      title: "Transaksi gagal dihapus",
      text: message,
      icon: "error",
      confirmButtonText: "Tutup",
    });
  }, [deleteState, router]);

  async function handleDeleteSubmit(event: FormEvent<HTMLFormElement>) {
    handledDeleteMessage.current = null;
    await confirmDelete(event);
  }

  return (
    <li className="scroll-mt-24 rounded-xl px-2 py-3 transition-colors hover:bg-slate-50/80" id={`transaction-${transaction.id}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ring-1 ring-inset ${
              transaction.type === "INCOME"
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                  : "bg-orange-50 text-orange-700 ring-orange-100"
            }`}
          >
            {transaction.type === "INCOME" ? "+" : "−"}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{transaction.category}</p>
            <p className="truncate text-xs text-zinc-500">
              {transaction.description || "Tanpa catatan"} · {dateLabel(new Date(transaction.date))}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-1 sm:shrink-0 sm:justify-start sm:gap-2">
          <span
            className={`shrink-0 whitespace-nowrap text-right text-xs font-semibold sm:min-w-32 sm:text-sm ${
              transaction.type === "INCOME" ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {transaction.type === "INCOME" ? "+" : "−"}
            <span className="tabular-nums">{rupiah(transaction.amount)}</span>
          </span>
          <button
            aria-label="Ubah transaksi"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-sky-700 transition hover:bg-sky-50 hover:text-sky-900"
            onClick={() => setOpen(true)}
            type="button"
          >
            <Pencil size={16} />
          </button>
          <form action={deleteAction} onSubmit={handleDeleteSubmit}>
            <input name="id" type="hidden" value={transaction.id} />
            <button
              aria-label="Hapus transaksi"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-rose-600 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
              disabled={deleting}
              type="submit"
            >
              <Trash2 size={16} />
            </button>
          </form>
        </div>
      </div>
      {open && (
        <Modal title="Edit transaksi" onClose={() => setOpen(false)}>
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  className="text-lg font-semibold text-zinc-900"
                >
                  Edit transaksi
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Perbarui detail transaksi pribadimu.
                </p>
              </div>
              <button
                aria-label="Tutup modal edit"
                className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <form action={action} className="grid gap-3 sm:grid-cols-2">
              <input name="id" type="hidden" value={transaction.id} />
              <label className="text-xs font-semibold text-slate-500">
                Jenis
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-ink shadow-sm"
                  defaultValue={transaction.type}
                  name="type"
                  onChange={(event) =>
                    setTransactionType(event.target.value as "INCOME" | "EXPENSE")
                  }
                >
                  <option value="EXPENSE">Pengeluaran</option>
                  <option value="INCOME">Pemasukan</option>
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Nominal (Rp)
                <AmountInput
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-right text-sm tabular-nums text-ink shadow-sm"
                  defaultValue={transaction.amount}
                  min={1}
                  name="amount"
                  required
                />
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Kategori
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-ink shadow-sm"
                  key={`${transaction.id}-${transactionType}`}
                  defaultValue={
                    categoriesByType(transactionType).includes(
                      transaction.category as never,
                    )
                      ? transaction.category
                      : ""
                  }
                  name="category"
                  required
                >
                  <option value="">Pilih kategori</option>
                  {!categoriesByType(transactionType).includes(
                    transaction.category as never,
                  ) && transaction.category && (
                    <option value={transaction.category}>
                      {transaction.category} (lama)
                    </option>
                  )}
                  {categoriesByType(transactionType).map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-500">
                Tanggal
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-ink shadow-sm"
                  defaultValue={new Date(transaction.date).toISOString().slice(0, 10)}
                  name="date"
                  required
                  type="date"
                />
              </label>
              <label className="text-xs font-semibold text-slate-500 sm:col-span-2">
                Catatan
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm text-ink shadow-sm"
                  defaultValue={transaction.description ?? ""}
                  maxLength={240}
                  name="description"
                />
              </label>
              <div className="flex items-center justify-end gap-2 sm:col-span-2">
                <button
                  className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100"
                  onClick={() => setOpen(false)}
                  type="button"
                >
                  Batal
                </button>
                <button
                  className="rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-800 hover:to-teal-700 disabled:opacity-60"
                  disabled={pending}
                  type="submit"
                >
                  {pending ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              </div>
              <div className="sm:col-span-2">
                <ActionFeedback state={state} />
              </div>
            </form>
        </Modal>
      )}
    </li>
  );
}

export function TransactionList({
  transactions,
  categories,
  filters,
  page,
  pageSize,
  total,
}: {
  transactions: Transaction[];
  categories: string[];
  filters: { q: string; type: string; category: string; from: string; to: string };
  page: number;
  pageSize: number;
  total: number;
}) {
  if (total === 0 && !filters.q && filters.type === "ALL" && filters.category === "ALL" && !filters.from && !filters.to) {
    return (
      <p className="py-10 text-center text-sm text-slate-400">
        Belum ada transaksi. Tambahkan transaksi pertamamu.
      </p>
    );
  }

  return (
    <>
      <form action="/dashboard/transactions" className="grid gap-2 rounded-2xl bg-slate-50/80 p-3 sm:grid-cols-2 sm:p-4">
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          {[{ label: "Bulan ini", range: monthRange() }, { label: "30 hari", range: last30Days() }].map(({ label, range }) => <a key={label} href={`/dashboard/transactions?from=${range[0]}&to=${range[1]}`} className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-100">{label}</a>)}
        </div>
        <input
          name="q"
          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 shadow-sm placeholder:text-zinc-400"
          placeholder="Cari kategori atau catatan"
          defaultValue={filters.q}
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            name="type"
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 shadow-sm"
            defaultValue={filters.type}
          >
            <option value="ALL">Semua jenis</option>
            <option value="INCOME">Pemasukan</option>
            <option value="EXPENSE">Pengeluaran</option>
          </select>
          <select
            name="category"
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 shadow-sm"
            defaultValue={filters.category}
          >
            <option value="ALL">Semua kategori</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <input
          aria-label="Tanggal mulai"
          name="from"
          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 shadow-sm"
          type="date"
          defaultValue={filters.from}
        />
        <input
          aria-label="Tanggal selesai"
          name="to"
          className="h-10 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 shadow-sm"
          type="date"
          defaultValue={filters.to}
        />
        <div className="flex items-center gap-2 sm:col-span-2">
          <button className="h-10 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-900/15 transition hover:from-emerald-800 hover:to-teal-700" type="submit">Terapkan filter</button>
          <a className="inline-flex h-10 items-center rounded-xl px-4 text-sm font-medium text-zinc-600 transition hover:bg-white hover:text-zinc-900" href="/dashboard/transactions">Reset</a>
          <span className="ml-auto text-xs text-zinc-500">{total.toLocaleString("id-ID")} transaksi ditemukan</span>
        </div>
        <div className="flex items-center justify-between sm:col-span-2">
          <a className="inline-flex h-9 items-center rounded-xl border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-800 transition hover:bg-violet-100" href="/api/transactions/export">Ekspor CSV</a>
          <p className="text-xs text-zinc-500">Ekspor mencakup seluruh transaksi.</p>
        </div>
      </form>
      <ul className="mt-3 divide-y divide-zinc-100">
        {transactions.length ? (
          transactions.map((transaction) => (
            <EditableTransaction key={transaction.id} transaction={transaction} />
          ))
        ) : (
          <li className="py-8 text-center text-sm text-zinc-500">
            Tidak ada transaksi yang cocok dengan filter.
          </li>
        )}
      </ul>
      {total > pageSize && (
        <nav aria-label="Halaman transaksi" className="mt-3 flex items-center justify-between border-t border-slate-100 py-3 text-sm">
          {page > 1 ? <a className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-emerald-800 transition hover:bg-emerald-50" href={pageHref(page - 1, filters)}><ChevronUp size={16} /> Sebelumnya</a> : <span />}
          <span className="text-xs text-zinc-500">Halaman {page} dari {Math.ceil(total / pageSize)}</span>
          {page * pageSize < total ? <a className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-emerald-800 transition hover:bg-emerald-50" href={pageHref(page + 1, filters)}>Berikutnya <ChevronDown size={16} /></a> : <span />}
        </nav>
      )}
    </>
  );
}

function monthRange(): [string, string] {
  const now = new Date();
  return [new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10), now.toISOString().slice(0, 10)];
}

function last30Days(): [string, string] {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 29);
  return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)];
}

function pageHref(page: number, filters: { q: string; type: string; category: string; from: string; to: string }) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.type !== "ALL") params.set("type", filters.type);
  if (filters.category !== "ALL") params.set("category", filters.category);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  params.set("page", String(page));
  return `/dashboard/transactions?${params.toString()}`;
}

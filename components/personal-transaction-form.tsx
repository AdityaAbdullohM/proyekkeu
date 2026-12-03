"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { createPersonalTransaction } from "@/app/actions/personal";
import { ActionFeedback } from "@/components/action-feedback";
import { useConfirmationSubmit } from "@/components/confirmation-submit";
import { initialActionState } from "@/lib/action-state";

export function PersonalTransactionForm() {
  const confirmSave = useConfirmationSubmit({
    title: "Simpan transaksi?",
    text: "Data transaksi ini akan ditambahkan ke catatan keuangan Anda.",
    confirmButtonText: "Ya, simpan",
  });
  const [state, action, pending] = useActionState(
    createPersonalTransaction,
    initialActionState,
  );
  return (
    <form action={action} className="space-y-4" onSubmit={confirmSave}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-600">
          Jenis transaksi
          <select
            className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-zinc-900"
            name="type"
          >
            <option value="EXPENSE">Pengeluaran</option>
            <option value="INCOME">Pemasukan</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-600">
          Nominal (Rp)
          <input
            className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900 tabular-nums"
            min="1"
            name="amount"
            placeholder="150000"
            required
            step="0.01"
            type="number"
          />
        </label>
        <label className="text-sm font-medium text-slate-600">
          Kategori
          <input
            className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900"
            maxLength={60}
            name="category"
            placeholder="Makanan, transportasi..."
            required
          />
        </label>
        <label className="text-sm font-medium text-slate-600">
          Tanggal
          <input
            className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900"
            defaultValue={new Date().toISOString().slice(0, 10)}
            name="date"
            required
            type="date"
          />
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-600">
        Catatan <span className="font-normal text-slate-400">(opsional)</span>
        <input
          className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900"
          maxLength={240}
          name="description"
          placeholder="Tambahkan keterangan"
        />
      </label>
      <button
        className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700"
        disabled={pending}
        type="submit"
      >
        <Plus size={16} />
        {pending ? "Menyimpan..." : "Simpan transaksi"}
      </button>
      <ActionFeedback state={state} />
    </form>
  );
}

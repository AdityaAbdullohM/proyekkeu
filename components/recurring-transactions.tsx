"use client";

import { useActionState } from "react";
import { createRecurringTransaction } from "@/app/actions/personal";
import { AmountInput } from "@/components/amount-input";
import { ActionFeedback } from "@/components/action-feedback";
import { initialActionState } from "@/lib/action-state";
import { categoriesByType } from "@/lib/transaction-categories";
import { useState } from "react";

export function RecurringTransactionForm() {
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [state, action, pending] = useActionState(createRecurringTransaction, initialActionState);
  return <form action={action} className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <select name="type" value={type} onChange={e => setType(e.target.value as "INCOME" | "EXPENSE")} className="rounded-lg border px-3 py-2 text-sm"><option value="EXPENSE">Pengeluaran</option><option value="INCOME">Pemasukan</option></select>
      <AmountInput name="amount" min={1} required placeholder="Nominal (Rp)" className="rounded-lg border px-3 py-2 text-right" />
      <select name="category" required key={type} className="rounded-lg border px-3 py-2 text-sm"><option value="">Pilih kategori</option>{categoriesByType(type).map(x => <option key={x}>{x}</option>)}</select>
      <input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="rounded-lg border px-3 py-2 text-sm" />
    </div>
    <input name="description" maxLength={240} placeholder="Catatan (opsional)" className="w-full rounded-lg border px-3 py-2 text-sm" />
    <p className="text-xs text-zinc-500">Transaksi dicatat otomatis tiap bulan pada tanggal yang dipilih.</p>
    <button disabled={pending} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">{pending ? "Menyimpan..." : "Buat jadwal bulanan"}</button>
    <ActionFeedback state={state} />
  </form>;
}

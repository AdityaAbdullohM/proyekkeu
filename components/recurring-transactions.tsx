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
      <select name="type" value={type} onChange={e => setType(e.target.value as "INCOME" | "EXPENSE")} className={`rounded-xl border px-3 py-2.5 text-sm font-medium shadow-sm ${type === "INCOME" ? "border-emerald-200 bg-emerald-50/50 text-emerald-900" : "border-orange-200 bg-orange-50/50 text-orange-900"}`}><option value="EXPENSE">Pengeluaran</option><option value="INCOME">Pemasukan</option></select>
      <AmountInput name="amount" min={1} required placeholder="Nominal (Rp)" className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-right shadow-sm" />
      <select name="category" required key={type} className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm shadow-sm"><option value="">Pilih kategori</option>{categoriesByType(type).map(x => <option key={x}>{x}</option>)}</select>
      <input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm shadow-sm" />
    </div>
    <input name="description" maxLength={240} placeholder="Catatan (opsional)" className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm shadow-sm" />
    <p className="text-xs text-zinc-500">Transaksi dicatat otomatis tiap bulan pada tanggal yang dipilih.</p>
    <button disabled={pending} className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-900/15 transition hover:-translate-y-0.5 hover:from-amber-600 hover:to-orange-600 active:translate-y-0">{pending ? "Menyimpan..." : "Buat jadwal bulanan"}</button>
    <ActionFeedback state={state} />
  </form>;
}

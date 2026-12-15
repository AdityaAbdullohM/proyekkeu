"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useActionState } from "react";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { createPersonalTransaction } from "@/app/actions/personal";
import { AmountInput } from "@/components/amount-input";
import { ActionFeedback } from "@/components/action-feedback";
import { useConfirmationSubmit } from "@/components/confirmation-submit";
import { initialActionState } from "@/lib/action-state";
import { categoriesByType } from "@/lib/transaction-categories";

export function PersonalTransactionForm() {
  const router = useRouter();
  const [transactionType, setTransactionType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const handledMessage = useRef<string | null>(null);
  const confirmSave = useConfirmationSubmit({
    title: "Simpan transaksi?",
    text: "Data transaksi ini akan ditambahkan ke catatan keuangan Anda.",
    confirmButtonText: "Ya, simpan",
  });
  const [state, action, pending] = useActionState(
    createPersonalTransaction,
    initialActionState,
  );

  useEffect(() => {
    const message = state.success ?? state.error;
    if (!message || handledMessage.current === message) return;
    handledMessage.current = message;

    if (state.success) {
      void Swal.fire({
        title: "Transaksi berhasil",
        text: state.success,
        icon: "success",
        confirmButtonText: "Oke",
        confirmButtonColor: "#059669",
      }).then(() => router.refresh());
      return;
    }

    void Swal.fire({
      title: "Transaksi gagal disimpan",
      text: message,
      icon: "error",
      confirmButtonText: "Tutup",
    });
  }, [state, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    handledMessage.current = null;
    await confirmSave(event);
  }

  return (
    <form action={action} className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-zinc-700">
          Jenis transaksi
          <select
            className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 font-medium text-zinc-900 shadow-sm transition ${transactionType === "INCOME" ? "border-emerald-200 bg-emerald-50/50" : "border-orange-200 bg-orange-50/50"}`}
            name="type"
            onChange={(event) =>
              setTransactionType(event.target.value as "INCOME" | "EXPENSE")
            }
            value={transactionType}
          >
            <option value="EXPENSE">Pengeluaran</option>
            <option value="INCOME">Pemasukan</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-zinc-700">
          Nominal (Rp)
          <AmountInput
            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-right font-medium tabular-nums text-zinc-900 shadow-sm"
            min={1}
            name="amount"
            placeholder="150.000"
            required
          />
        </label>
        <label className="text-sm font-semibold text-zinc-700">
          Kategori
          <select
            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-zinc-900 shadow-sm"
            key={transactionType}
            name="category"
            required
          >
            <option value="">Pilih kategori</option>
            {categoriesByType(transactionType).map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-zinc-700">
          Tanggal
          <input
            className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-zinc-900 shadow-sm"
            defaultValue={new Date().toISOString().slice(0, 10)}
            name="date"
            required
            type="date"
          />
        </label>
      </div>
      <label className="block text-sm font-semibold text-zinc-700">
        Catatan <span className="font-normal text-slate-400">(opsional)</span>
        <input
          className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-zinc-900 shadow-sm"
          maxLength={240}
          name="description"
          placeholder="Tambahkan keterangan"
        />
      </label>
      <button
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:from-emerald-800 hover:to-teal-700 active:translate-y-0"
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

"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { deleteGroupExpense, updateGroupExpense } from "@/app/actions/group";
import { AmountInput } from "@/components/amount-input";
import { useConfirmationSubmit } from "@/components/confirmation-submit";
import { Modal } from "@/components/modal";
import { INDONESIAN_BANKS } from "@/lib/indonesian-banks";
import { initialActionState } from "@/lib/action-state";

export function ManageGroupExpense({ expense }: {
  expense: { id: string; title: string; totalAmount: number; date: string; bankName: string | null; isBankTransfer: boolean };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteState, deleteAction, deleting] = useActionState(deleteGroupExpense, initialActionState);
  const handledMessage = useRef<string | null>(null);
  const confirmDelete = useConfirmationSubmit({
    title: "Hapus pengeluaran ini?",
    text: "Catatan ini akan dihapus dari grup.",
    confirmButtonText: "Hapus pengeluaran",
  });
  useEffect(() => {
    const message = deleteState.success ?? deleteState.error;
    if (!message || handledMessage.current === message) return;
    handledMessage.current = message;
    void Swal.fire({
      title: deleteState.success ? "Pengeluaran dihapus" : "Penghapusan gagal",
      text: message,
      icon: deleteState.success ? "success" : "error",
      confirmButtonText: "Oke",
    }).then(() => {
      if (deleteState.success) router.refresh();
    });
  }, [deleteState, router]);
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50" onClick={() => setOpen(true)} type="button">Edit</button>
      <form action={deleteAction} onSubmit={confirmDelete}>
        <input name="expenseId" type="hidden" value={expense.id} />
        <button className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100" disabled={deleting} type="submit">{deleting ? "Menghapus..." : "Hapus"}</button>
      </form>
      {open && <Modal onClose={() => setOpen(false)} title="Edit pengeluaran" size="sm">
        <div className="mb-5">
          <h3 className="text-lg font-semibold text-zinc-900">Edit pengeluaran</h3>
          <p className="mt-1 text-sm text-zinc-500">Nominal bagian anggota dihitung ulang mengikuti total baru.</p>
        </div>
        <form action={updateGroupExpense} className="space-y-4">
          <input name="expenseId" type="hidden" value={expense.id} />
          <label className="block text-sm font-medium text-zinc-700">Nama pengeluaran
            <input className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-sm" defaultValue={expense.title} maxLength={100} minLength={2} name="title" required />
          </label>
          <label className="block text-sm font-medium text-zinc-700">Total pengeluaran
            <AmountInput className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-right text-sm" defaultValue={expense.totalAmount} min={0.01} name="totalAmount" required />
          </label>
          <label className="block text-sm font-medium text-zinc-700">Tanggal
            <input className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-sm" defaultValue={expense.date.slice(0, 10)} name="date" required type="date" />
          </label>
          {expense.isBankTransfer && <label className="block text-sm font-medium text-zinc-700">Nama bank
            <select className="mt-1.5 h-11 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm" defaultValue={expense.bankName ?? ""} name="bankName" required>
              <option disabled value="">Pilih bank</option>
              {INDONESIAN_BANKS.map((bank) => <option key={bank} value={bank}>{bank}</option>)}
            </select>
          </label>}
          <div className="flex justify-end gap-2">
            <button className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50" onClick={() => setOpen(false)} type="button">Batal</button>
            <button className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900" type="submit">Simpan perubahan</button>
          </div>
        </form>
      </Modal>}
    </div>
  );
}

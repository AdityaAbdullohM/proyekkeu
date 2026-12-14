"use client";

import { useState } from "react";
import { requestSplitPayment } from "@/app/actions/group";
import { Modal } from "@/components/modal";

export function SplitPaymentProofForm({ splitId, amountLabel }: { splitId: string; amountLabel: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="rounded-lg bg-cyan-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-cyan-800" onClick={() => setOpen(true)} type="button">
        Ajukan pembayaran
      </button>
      {open && <Modal onClose={() => setOpen(false)} title="Ajukan pembayaran" size="sm">
        <div className="mb-5">
          <p className="text-lg font-semibold text-zinc-900">Bukti pembayaran</p>
          <p className="mt-1 text-sm text-zinc-500">Lampirkan bukti transfer sebesar <strong className="text-zinc-800">{amountLabel}</strong>. Pembuat pengeluaran akan memeriksanya.</p>
        </div>
        <form action={requestSplitPayment} className="space-y-4">
          <input name="splitId" type="hidden" value={splitId} />
          <label className="block rounded-xl border border-dashed border-cyan-300 bg-cyan-50/60 p-4 text-sm text-zinc-700">
            Pilih gambar bukti
            <input accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-100 file:px-3 file:py-2 file:font-semibold file:text-cyan-900" name="paymentProof" required type="file" />
            <span className="mt-2 block text-xs text-zinc-500">PNG, JPG, atau WebP · maksimal 5 MB</span>
          </label>
          <div className="flex justify-end gap-2">
            <button className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50" onClick={() => setOpen(false)} type="button">Batal</button>
            <button className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800" type="submit">Kirim bukti</button>
          </div>
        </form>
      </Modal>}
    </>
  );
}

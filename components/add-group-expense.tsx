"use client";

import { useState } from "react";
import { useActionState } from "react";
import { Plus, X } from "lucide-react";
import { addGroupExpense } from "@/app/actions/group";
import { AmountInput } from "@/components/amount-input";
import { ActionFeedback } from "@/components/action-feedback";
import { Modal } from "@/components/modal";
import { initialActionState } from "@/lib/action-state";
import { formatIDR } from "@/lib/format";
import {
  GROUP_PAYMENT_METHODS,
  type GroupPaymentMethod,
} from "@/lib/group-payment-methods";
import { INDONESIAN_BANKS } from "@/lib/indonesian-banks";

type Member = { id: string; label: string };

export function AddGroupExpense({
  groupId,
  members,
}: {
  groupId: string;
  members: Member[];
}) {
  const [open, setOpen] = useState(false);
  const [splitType, setSplitType] = useState<"EQUAL" | "EXACT">("EQUAL");
  const [paymentMethod, setPaymentMethod] =
    useState<GroupPaymentMethod>("CASH");
  const [selected, setSelected] = useState<string[]>(members.map(({ id }) => id));
  const [totalCents, setTotalCents] = useState(0);
  const [shareCents, setShareCents] = useState<Record<string, number>>({});
  const [state, action, pending] = useActionState(
    addGroupExpense,
    initialActionState,
  );

  function parseCents(value: string) {
    const normalized = value.replace(",", ".");
    if (!/^\d*(?:\.\d{0,2})?$/.test(normalized)) return 0;
    const [whole = "0", fraction = ""] = normalized.split(".");
    return Number(whole || "0") * 100 + Number(fraction.padEnd(2, "0"));
  }

  function toggleMember(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  const remainingCents =
    totalCents -
    selected.reduce((total, id) => total + (shareCents[id] ?? 0), 0);

  return (
    <>
      <button
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-900/15 transition hover:-translate-y-0.5 hover:from-violet-800 hover:to-indigo-700"
        onClick={() => setOpen(true)}
        type="button"
      >
        <Plus size={16} /> Tambah pengeluaran
      </button>
      {open && (
        <Modal title="Pengeluaran patungan" onClose={() => setOpen(false)}>
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  Pengeluaran patungan
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Anda akan tercatat sebagai pihak yang membayar.
                </p>
              </div>
              <button
                aria-label="Tutup"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            <form action={action} className="space-y-4">
              <input name="groupId" type="hidden" value={groupId} />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-600 sm:col-span-2">
                  Nama pengeluaran
                  <input
                    className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900"
                    maxLength={100}
                    minLength={2}
                    name="title"
                    placeholder="Contoh: Makan malam"
                    required
                  />
                </label>
                <label className="text-sm font-medium text-slate-600">
                  Total (Rp)
                  <AmountInput
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-right tabular-nums text-ink outline-none focus:border-forest"
                    min={0.01}
                    name="totalAmount"
                    onAmountChange={(value) => setTotalCents(parseCents(value))}
                    placeholder="0"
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
                <label className="text-sm font-medium text-slate-600 sm:col-span-2">
                  Metode pembayaran
                  <select
                    className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900"
                    name="paymentMethod"
                    onChange={(event) =>
                      setPaymentMethod(event.target.value as GroupPaymentMethod)
                    }
                    required
                    value={paymentMethod}
                  >
                    {Object.entries(GROUP_PAYMENT_METHODS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                {paymentMethod === "QRIS" && (
                  <label className="text-sm font-medium text-slate-600 sm:col-span-2">
                    Gambar QRIS
                    <input
                      accept="image/png,image/jpeg,image/webp"
                      className="mt-1.5 block w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-sm file:font-medium"
                      name="qrisImage"
                      required
                      type="file"
                    />
                    <span className="mt-1 block text-xs font-normal text-slate-400">
                      PNG, JPG, atau WebP (maks. 800 KB)
                    </span>
                  </label>
                )}
                {(paymentMethod === "BANK_TRANSFER" ||
                  paymentMethod === "DANA" ||
                  paymentMethod === "SHOPEEPAY") && (
                  <label className="text-sm font-medium text-slate-600 sm:col-span-2">
                    {paymentMethod === "BANK_TRANSFER" && <>
                      Nama bank
                      <select className="mt-1.5 mb-3 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900" defaultValue="" name="bankName" required>
                        <option disabled value="">Pilih bank</option>
                        {INDONESIAN_BANKS.map((bank) => <option key={bank} value={bank}>{bank}</option>)}
                      </select>
                    </>}
                    {paymentMethod === "BANK_TRANSFER"
                      ? "Nomor rekening"
                      : "Nomor e-wallet"}
                    <input
                      autoComplete="off"
                      className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900"
                      inputMode="numeric"
                      maxLength={64}
                      name="paymentAccountNumber"
                      placeholder={
                        paymentMethod === "BANK_TRANSFER"
                          ? "Masukkan nomor rekening"
                          : "Masukkan nomor e-wallet"
                      }
                      required
                      type="text"
                    />
                  </label>
                )}
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-600">
                  Metode pembagian
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {(["EQUAL", "EXACT"] as const).map((type) => (
                    <label
                      key={type}
                      className={`cursor-pointer rounded-lg border p-3 text-sm ${
                        splitType === type
                          ? "border-zinc-900 bg-zinc-50 text-zinc-900"
                          : "border-zinc-200 text-zinc-600"
                      }`}
                    >
                      <input
                        checked={splitType === type}
                        className="sr-only"
                        name="splitType"
                        onChange={() => setSplitType(type)}
                        type="radio"
                        value={type}
                      />
                      <span className="font-semibold">
                        {type === "EQUAL" ? "Bagi rata" : "Nominal khusus"}
                      </span>
                      <span className="mt-1 block text-xs opacity-70">
                        {type === "EQUAL" ? "Sama besar untuk tiap anggota" : "Atur bagian per anggota"}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-600">
                  Anggota yang ikut
                </legend>
                <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border border-zinc-200 p-3">
                  {members.map((member) => (
                    <label key={member.id} className="flex items-center gap-3 text-sm">
                      <input
                        checked={selected.includes(member.id)}
                        className="h-4 w-4 accent-zinc-900"
                        name="participantIds"
                        onChange={() => toggleMember(member.id)}
                        type="checkbox"
                        value={member.id}
                      />
                      <span className="min-w-0 flex-1 truncate">{member.label}</span>
                      {splitType === "EXACT" && selected.includes(member.id) && (
                        <AmountInput
                          aria-label={`Nominal bagian ${member.label}`}
                          className="w-32 rounded-lg border border-zinc-200 px-2 py-1.5 text-right text-sm tabular-nums"
                          min={0}
                          name={`amount_${member.id}`}
                          placeholder="Rp"
                          required
                          onAmountChange={(value) =>
                            setShareCents((current) => ({
                              ...current,
                              [member.id]: parseCents(value),
                            }))
                          }
                        />
                      )}
                    </label>
                  ))}
                </div>
              </fieldset>
              {splitType === "EXACT" && (
                <p
                  aria-live="polite"
                  className={`text-sm font-medium tabular-nums ${
                    remainingCents < 0 ? "text-rose-600" : "text-zinc-600"
                  }`}
                >
                  Sisa pembagian:{" "}
                  {formatIDR(remainingCents / 100)}
                </p>
              )}
              <button
                className="h-11 w-full rounded-lg bg-emerald-800 px-4 font-semibold text-white transition hover:bg-emerald-900"
                disabled={
                  pending ||
                  selected.length === 0 ||
                  (splitType === "EXACT" && remainingCents !== 0)
                }
                type="submit"
              >
                {pending ? "Menyimpan..." : "Simpan pengeluaran"}
              </button>
              <ActionFeedback state={state} />
            </form>
        </Modal>
      )}
    </>
  );
}

"use client";

import { useState } from "react";
import { settleDebt } from "@/app/actions/group";
import { AmountInput } from "@/components/amount-input";
import { useConfirmationSubmit } from "@/components/confirmation-submit";
import { formatIDR } from "@/lib/format";

export function SettleDebtForm({
  groupId,
  receiverId,
  receiverName,
  amountCents,
}: {
  groupId: string;
  receiverId: string;
  receiverName: string;
  amountCents: number;
}) {
  const [paymentCents, setPaymentCents] = useState(amountCents);
  const amountLabel = formatIDR(paymentCents / 100);
  const confirmSettlement = useConfirmationSubmit({
    title: "Konfirmasi pembayaran?",
    text: `Catat pembayaran ${amountLabel} kepada ${receiverName}?`,
    confirmButtonText: "Ya, catat",
  });

  return (
    <form action={settleDebt} onSubmit={confirmSettlement} className="flex flex-wrap items-end gap-2">
      <input name="groupId" type="hidden" value={groupId} />
      <input name="receiverId" type="hidden" value={receiverId} />
      <input name="amountCents" type="hidden" value={paymentCents} />
      <label className="grid gap-1 text-[11px] font-medium text-zinc-500">
        Jumlah bayar
        <AmountInput
          aria-label={`Jumlah pembayaran kepada ${receiverName}`}
          className="w-36 rounded-md border border-zinc-200 px-2 py-1.5 text-right text-xs text-zinc-800"
          defaultValue={amountCents / 100}
          min={1}
          name="paymentAmount"
          onAmountChange={(value) => {
            const cents = Math.round(Number(value) * 100);
            setPaymentCents(Number.isSafeInteger(cents) ? cents : 0);
          }}
          required
        />
      </label>
      <button
        className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
        type="submit"
      >
        Catat pembayaran
      </button>
      <span className="w-full text-[11px] text-zinc-500">Sisa utang {formatIDR(amountCents / 100)}</span>
    </form>
  );
}

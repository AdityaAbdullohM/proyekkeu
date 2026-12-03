"use client";

import { settleDebt } from "@/app/actions/group";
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
  const amountLabel = formatIDR(amountCents / 100);
  const confirmSettlement = useConfirmationSubmit({
    title: "Konfirmasi pelunasan?",
    text: `Catat pelunasan ${amountLabel} kepada ${receiverName}?`,
    confirmButtonText: "Ya, lunasi",
  });

  return (
    <form action={settleDebt} onSubmit={confirmSettlement}>
      <input name="groupId" type="hidden" value={groupId} />
      <input name="receiverId" type="hidden" value={receiverId} />
      <input name="amountCents" type="hidden" value={amountCents} />
      <button
        className="rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        type="submit"
      >
        Tandai lunas
      </button>
    </form>
  );
}

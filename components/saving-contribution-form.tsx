"use client";

import { useActionState } from "react";
import { addSavingContribution } from "@/app/actions/planning";
import { ActionFeedback } from "@/components/action-feedback";
import { AmountInput } from "@/components/amount-input";
import { initialActionState } from "@/lib/action-state";

export function SavingContributionForm({ goalId }: { goalId: string }) {
  const [state, action, pending] = useActionState(addSavingContribution, initialActionState);
  return (
    <form action={action} className="mt-2 flex flex-wrap items-start gap-2">
      <input type="hidden" name="goalId" value={goalId} />
      <AmountInput className="h-9 min-w-0 flex-1 rounded-lg border border-zinc-200 px-3 text-right text-xs" name="amount" placeholder="Nominal setoran" min={1} required aria-label="Nominal setoran" />
      <button className="h-9 rounded-lg border border-emerald-200 px-3 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60" disabled={pending}>
        {pending ? "Mencatat..." : "Tambah setoran"}
      </button>
      <div className="w-full"><ActionFeedback state={state} /></div>
    </form>
  );
}

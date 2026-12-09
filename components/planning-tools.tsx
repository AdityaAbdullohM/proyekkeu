"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Bell, Plus } from "lucide-react";
import Swal from "sweetalert2";
import { saveBudget, saveSavingGoal } from "@/app/actions/planning";
import { ActionFeedback } from "@/components/action-feedback";
import { AmountInput } from "@/components/amount-input";
import { initialActionState } from "@/lib/action-state";
import { formatIDR } from "@/lib/format";
import { EXPENSE_CATEGORIES } from "@/lib/transaction-categories";
import { SavingContributionForm } from "@/components/saving-contribution-form";

type Budget = { category: string; amount: number; spent: number; projected: number | null };
type SavingGoal = { id: string; name: string; targetAmount: number; savedAmount: number; deadline: string | null };

export function PlanningTools({ budgets, goals }: { budgets: Budget[]; goals: SavingGoal[] }) {
  const [budgetState, budgetAction, savingBudget] = useActionState(saveBudget, initialActionState);
  const [goalState, goalAction, savingGoal] = useActionState(saveSavingGoal, initialActionState);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const handledBudget = useRef<string | null>(null);
  const handledGoal = useRef<string | null>(null);

  useEffect(() => {
    setReminderEnabled(localStorage.getItem("ruangsado.reminder") === "enabled");
  }, []);

  useEffect(() => {
    const message = budgetState.success ?? budgetState.error;
    if (!message || handledBudget.current === message) return;
    handledBudget.current = message;
    void Swal.fire({
      title: budgetState.success ? "Anggaran berhasil" : "Anggaran gagal",
      text: message,
      icon: budgetState.success ? "success" : "error",
      confirmButtonText: "Oke",
    });
  }, [budgetState]);

  useEffect(() => {
    const message = goalState.success ?? goalState.error;
    if (!message || handledGoal.current === message) return;
    handledGoal.current = message;
    void Swal.fire({
      title: goalState.success ? "Target berhasil" : "Target gagal",
      text: message,
      icon: goalState.success ? "success" : "error",
      confirmButtonText: "Oke",
    });
  }, [goalState]);

  async function toggleReminder() {
    if (!("Notification" in window)) {
      await Swal.fire({ icon: "warning", title: "Notifikasi tidak didukung", text: "Gunakan browser yang mendukung notifikasi." });
      return;
    }
    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    if (permission !== "granted") {
      await Swal.fire({ icon: "warning", title: "Izin ditolak", text: "Aktifkan izin notifikasi pada pengaturan browser." });
      return;
    }
    const enabled = !reminderEnabled;
    setReminderEnabled(enabled);
    localStorage.setItem("ruangsado.reminder", enabled ? "enabled" : "disabled");
    if (enabled) new Notification("Pengingat RuangSaldo", { body: "Jangan lupa catat pemasukan dan pengeluaran hari ini." });
  }

  const currentMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <article className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">Anggaran bulanan</h2>
          <p className="mt-1 text-sm text-zinc-500">Pantau penggunaan dana per kategori.</p>
        </div>
        <form action={budgetAction} className="mt-4 grid gap-3 sm:grid-cols-3">
          <select className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="category" required>
            <option value="">Pilih kategori</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <AmountInput className="rounded-lg border border-zinc-200 px-3 py-2 text-right text-sm" name="amount" placeholder="Nominal" min={1} required />
          <input className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="month" type="month" defaultValue={currentMonth} required />
          <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 sm:col-span-3" disabled={savingBudget}>
            <Plus size={15} /> {savingBudget ? "Menyimpan..." : "Simpan anggaran"}
          </button>
        </form>
        <ActionFeedback state={budgetState} />
        <div className="mt-5 space-y-4">
          {budgets.map((budget) => {
            const rawPercentage = budget.amount ? (budget.spent / budget.amount) * 100 : 0;
            const percentage = Math.min(100, rawPercentage);
            return (
              <div className="border-b border-zinc-100 pb-4 last:border-0 last:pb-0" key={budget.category}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-zinc-800">{budget.category}</span>
                  <span className={`shrink-0 text-xs font-semibold tabular-nums ${rawPercentage >= 100 ? "text-rose-700" : rawPercentage >= 80 ? "text-amber-700" : "text-zinc-500"}`}>{Math.round(rawPercentage)}%</span>
                </div>
                <p className="mt-1 text-xs tabular-nums text-zinc-500">Terpakai {formatIDR(budget.spent)} <span className="text-zinc-300">/</span> Anggaran {formatIDR(budget.amount)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className={`h-full rounded-full ${rawPercentage >= 100 ? "bg-rose-500" : rawPercentage >= 80 ? "bg-amber-500" : "bg-emerald-600"}`} style={{ width: `${percentage}%` }} /></div>
                <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
                  {rawPercentage >= 100 ? <span className="font-medium text-rose-700">Lewat {formatIDR(budget.spent - budget.amount)}</span> : <span className="text-zinc-600">Sisa {formatIDR(budget.amount - budget.spent)}</span>}
                  {budget.projected !== null && <span className={budget.projected > budget.amount ? "text-rose-700" : "text-zinc-500"}>Proyeksi {formatIDR(budget.projected)}</span>}
                </div>
              </div>
            );
          })}
          {!budgets.length && <p className="text-sm text-zinc-500">Belum ada anggaran bulan ini.</p>}
        </div>
      </article>

      <article className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="text-base font-semibold text-zinc-900">Target tabungan</h2><p className="mt-1 text-sm text-zinc-500">Lihat kemajuan dan catat setoran.</p></div>
          <button onClick={toggleReminder} type="button" aria-label={reminderEnabled ? "Matikan pengingat pencatatan" : "Aktifkan pengingat pencatatan"} className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${reminderEnabled ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"}`} title="Pengingat pencatatan">
            <Bell size={15} /> <span className="hidden sm:inline">Pengingat</span>
          </button>
        </div>
        <form action={goalAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="name" placeholder="Nama target" required />
          <AmountInput className="rounded-lg border border-zinc-200 px-3 py-2 text-right text-sm" name="targetAmount" placeholder="Target" min={1} required />
          <AmountInput className="rounded-lg border border-zinc-200 px-3 py-2 text-right text-sm" name="savedAmount" placeholder="Sudah terkumpul" min={0} />
          <input className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="deadline" type="date" />
          <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 sm:col-span-2" disabled={savingGoal}>
            <Plus size={15} /> {savingGoal ? "Menambahkan..." : "Tambah target"}
          </button>
        </form>
        <ActionFeedback state={goalState} />
        <div className="mt-5 space-y-4">
          {goals.map((goal) => {
            const percentage = goal.targetAmount ? Math.min(100, (goal.savedAmount / goal.targetAmount) * 100) : 0;
            const daysLeft = goal.deadline ? Math.ceil((new Date(`${goal.deadline.slice(0, 10)}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000) : null;
            return (
              <div className="border-b border-zinc-100 pb-4 last:border-0 last:pb-0" key={goal.id}>
                <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate text-sm font-medium text-zinc-800">{goal.name}</span><span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-600">{Math.round(percentage)}%</span></div>
                <p className="mt-1 text-xs tabular-nums text-zinc-500">Terkumpul {formatIDR(goal.savedAmount)} <span className="text-zinc-300">/</span> Target {formatIDR(goal.targetAmount)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${percentage}%` }} /></div>
                <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-zinc-500">
                  <span>{goal.savedAmount >= goal.targetAmount ? "Target tercapai" : `Kurang ${formatIDR(goal.targetAmount - goal.savedAmount)}`}</span>
                  {daysLeft !== null && <span>{daysLeft < 0 ? `Tenggat lewat ${Math.abs(daysLeft)} hari` : daysLeft === 0 ? "Tenggat hari ini" : `${daysLeft} hari menuju tenggat`}</span>}
                </div>
                {goal.savedAmount < goal.targetAmount && <SavingContributionForm goalId={goal.id} />}
              </div>
            );
          })}
          {!goals.length && <p className="text-sm text-zinc-500">Belum ada target tabungan.</p>}
        </div>
      </article>
    </div>
  );
}

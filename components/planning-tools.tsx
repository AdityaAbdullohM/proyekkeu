"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Bell, Plus, Target } from "lucide-react";
import Swal from "sweetalert2";
import { saveBudget, saveSavingGoal } from "@/app/actions/planning";
import { ActionFeedback } from "@/components/action-feedback";
import { AmountInput } from "@/components/amount-input";
import { initialActionState } from "@/lib/action-state";
import { formatIDR } from "@/lib/format";
import { EXPENSE_CATEGORIES } from "@/lib/transaction-categories";

type Budget = { category: string; amount: number; spent: number };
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
      <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
        <h2 className="text-base font-semibold text-zinc-900">Anggaran bulanan</h2>
        <form action={budgetAction} className="mt-4 grid gap-3 sm:grid-cols-3">
          <select className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="category" required>
            <option value="">Pilih kategori</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <AmountInput className="rounded-lg border border-zinc-200 px-3 py-2 text-right text-sm" name="amount" placeholder="Nominal" min={1} required />
          <input className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="month" type="month" defaultValue={currentMonth} required />
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-3" disabled={savingBudget}>
            <Plus size={15} /> {savingBudget ? "Menyimpan..." : "Simpan anggaran"}
          </button>
        </form>
        <ActionFeedback state={budgetState} />
        <div className="mt-4 space-y-3">
          {budgets.map((budget) => {
            const percentage = budget.amount ? Math.min(100, (budget.spent / budget.amount) * 100) : 0;
            return (
              <div key={budget.category}>
                <div className="flex justify-between text-sm"><span>{budget.category}</span><span className="tabular-nums">{formatIDR(budget.spent)} / {formatIDR(budget.amount)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-zinc-100"><div className={`h-2 rounded-full ${percentage >= 100 ? "bg-rose-500" : "bg-emerald-500"}`} style={{ width: `${percentage}%` }} /></div>
              </div>
            );
          })}
          {!budgets.length && <p className="text-sm text-zinc-500">Belum ada anggaran bulan ini.</p>}
        </div>
      </article>

      <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-zinc-900"><Target size={17} /> Target tabungan</h2>
          <button onClick={toggleReminder} type="button" className={`rounded-lg p-2 ${reminderEnabled ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-500"}`} title="Pengingat pencatatan">
            <Bell size={16} />
          </button>
        </div>
        <form action={goalAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="name" placeholder="Nama target" required />
          <AmountInput className="rounded-lg border border-zinc-200 px-3 py-2 text-right text-sm" name="targetAmount" placeholder="Target" min={1} required />
          <AmountInput className="rounded-lg border border-zinc-200 px-3 py-2 text-right text-sm" name="savedAmount" placeholder="Sudah terkumpul" min={0} />
          <input className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" name="deadline" type="date" />
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white sm:col-span-2" disabled={savingGoal}>
            <Plus size={15} /> {savingGoal ? "Menambahkan..." : "Tambah target"}
          </button>
        </form>
        <ActionFeedback state={goalState} />
        <div className="mt-4 space-y-3">
          {goals.map((goal) => {
            const percentage = goal.targetAmount ? Math.min(100, (goal.savedAmount / goal.targetAmount) * 100) : 0;
            return (
              <div key={goal.id}>
                <div className="flex justify-between text-sm"><span>{goal.name}</span><span className="tabular-nums">{formatIDR(goal.savedAmount)} / {formatIDR(goal.targetAmount)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-zinc-100"><div className="h-2 rounded-full bg-amber-500" style={{ width: `${percentage}%` }} /></div>
              </div>
            );
          })}
          {!goals.length && <p className="text-sm text-zinc-500">Belum ada target tabungan.</p>}
        </div>
      </article>
    </div>
  );
}

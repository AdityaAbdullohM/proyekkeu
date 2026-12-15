"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Bell, ChartNoAxesCombined, Plus, Target, Wallet } from "lucide-react";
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
  const totalBudget = budgets.reduce((sum, budget) => sum + budget.amount, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const totalSaved = goals.reduce((sum, goal) => sum + goal.savedAmount, 0);
  const budgetUsage = totalBudget ? Math.min(100, (totalSpent / totalBudget) * 100) : 0;

  return (
    <div>
      <section aria-label="Ringkasan perencanaan" className="mb-5 grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Anggaran dibuat</span><span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Wallet size={16} /></span></div><p className="mt-3 text-xl font-semibold tracking-tight text-zinc-900">{formatIDR(totalBudget)}</p><p className="mt-1 text-xs text-zinc-500">{budgets.length} kategori bulan ini</p></article>
        <article className="rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-cyan-800">Terpakai dari anggaran</span><span className="grid h-8 w-8 place-items-center rounded-xl bg-cyan-100 text-cyan-700"><ChartNoAxesCombined size={16} /></span></div><p className="mt-3 text-xl font-semibold tracking-tight text-zinc-900">{formatIDR(totalSpent)}</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cyan-100"><div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-teal-500 transition-[width] duration-700" style={{ width: `${budgetUsage}%` }} /></div></article>
        <article className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-violet-800">Tabungan terkumpul</span><span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-700"><Target size={16} /></span></div><p className="mt-3 text-xl font-semibold tracking-tight text-zinc-900">{formatIDR(totalSaved)}</p><p className="mt-1 text-xs text-zinc-500">{goals.length} target ditampilkan</p></article>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <article className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm shadow-zinc-900/[0.025]">
        <div className="border-b border-emerald-100 bg-gradient-to-r from-emerald-50/90 to-white p-5 sm:p-6">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Wallet size={19} /></span><div><h2 className="text-base font-semibold text-zinc-900">Anggaran bulanan</h2><p className="mt-0.5 text-sm text-zinc-500">Pantau penggunaan dana per kategori.</p></div></div>
        </div>
        <div className="p-5 sm:p-6">
        <form action={budgetAction} className="grid gap-3 sm:grid-cols-2">
          <select className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm shadow-sm" name="category" required>
            <option value="">Pilih kategori</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <AmountInput className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-right text-sm shadow-sm" name="amount" placeholder="Nominal" min={1} required />
          <input className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm shadow-sm sm:col-span-2" name="month" type="month" defaultValue={currentMonth} required />
          <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 px-3 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:from-emerald-800 hover:to-teal-700 disabled:opacity-60 sm:col-span-2" disabled={savingBudget}>
            <Plus size={15} /> {savingBudget ? "Menyimpan..." : "Simpan anggaran"}
          </button>
        </form>
        <ActionFeedback state={budgetState} />
        <div className="mt-5 space-y-3">
          {budgets.map((budget) => {
            const rawPercentage = budget.amount ? (budget.spent / budget.amount) * 100 : 0;
            const percentage = Math.min(100, rawPercentage);
            return (
              <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 transition hover:border-emerald-100 hover:bg-emerald-50/30" key={budget.category}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-zinc-800">{budget.category}</span>
                  <span className={`shrink-0 text-xs font-semibold tabular-nums ${rawPercentage >= 100 ? "text-rose-700" : rawPercentage >= 80 ? "text-amber-700" : "text-zinc-500"}`}>{Math.round(rawPercentage)}%</span>
                </div>
                <p className="mt-1 text-xs tabular-nums text-zinc-500">Terpakai {formatIDR(budget.spent)} <span className="text-zinc-300">/</span> Anggaran {formatIDR(budget.amount)}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200/70" role="progressbar" aria-label={`Penggunaan anggaran ${budget.category}`} aria-valuenow={Math.round(percentage)} aria-valuemin={0} aria-valuemax={100}><div className={`h-full rounded-full transition-[width] duration-700 ${rawPercentage >= 100 ? "bg-gradient-to-r from-rose-500 to-pink-500" : rawPercentage >= 80 ? "bg-gradient-to-r from-amber-400 to-orange-500" : "bg-gradient-to-r from-emerald-500 to-teal-500"}`} style={{ width: `${percentage}%` }} /></div>
                <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs">
                  {rawPercentage >= 100 ? <span className="font-medium text-rose-700">Lewat {formatIDR(budget.spent - budget.amount)}</span> : <span className="text-zinc-600">Sisa {formatIDR(budget.amount - budget.spent)}</span>}
                  {budget.projected !== null && <span className={budget.projected > budget.amount ? "text-rose-700" : "text-zinc-500"}>Proyeksi {formatIDR(budget.projected)}</span>}
                </div>
              </div>
            );
          })}
          {!budgets.length && <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-5 text-center"><p className="text-sm font-medium text-zinc-700">Belum ada anggaran bulan ini</p><p className="mt-1 text-xs text-zinc-500">Gunakan formulir di atas untuk menetapkan batas pertamamu.</p></div>}
        </div>
        </div>
      </article>

      <article className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm shadow-zinc-900/[0.025]">
        <div className="border-b border-violet-100 bg-gradient-to-r from-violet-50/90 to-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><Target size={19} /></span><div><h2 className="text-base font-semibold text-zinc-900">Target tabungan</h2><p className="mt-0.5 text-sm text-zinc-500">Lihat kemajuan dan catat setoran.</p></div></div>
          <button onClick={toggleReminder} type="button" aria-label={reminderEnabled ? "Matikan pengingat pencatatan" : "Aktifkan pengingat pencatatan"} className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${reminderEnabled ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-violet-200 bg-white/80 text-violet-700 hover:bg-violet-50"}`} title="Pengingat pencatatan">
            <Bell size={15} /> <span className="hidden sm:inline">Pengingat</span>
          </button>
        </div>
        </div>
        <div className="p-5 sm:p-6">
        <form action={goalAction} className="grid gap-3 sm:grid-cols-2">
          <input className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm shadow-sm" name="name" placeholder="Nama target" required />
          <AmountInput className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-right text-sm shadow-sm" name="targetAmount" placeholder="Target" min={1} required />
          <AmountInput className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-right text-sm shadow-sm" name="savedAmount" placeholder="Sudah terkumpul" min={0} />
          <input className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm shadow-sm" name="deadline" type="date" />
          <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-sm font-semibold text-white shadow-sm shadow-violet-900/15 transition hover:-translate-y-0.5 hover:from-violet-700 hover:to-fuchsia-700 disabled:opacity-60 sm:col-span-2" disabled={savingGoal}>
            <Plus size={15} /> {savingGoal ? "Menambahkan..." : "Tambah target"}
          </button>
        </form>
        <ActionFeedback state={goalState} />
        <div className="mt-5 space-y-3">
          {goals.map((goal) => {
            const percentage = goal.targetAmount ? Math.min(100, (goal.savedAmount / goal.targetAmount) * 100) : 0;
            const daysLeft = goal.deadline ? Math.ceil((new Date(`${goal.deadline.slice(0, 10)}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000) : null;
            return (
              <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 transition hover:border-violet-100 hover:bg-violet-50/30" key={goal.id}>
                <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate text-sm font-medium text-zinc-800">{goal.name}</span><span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-600">{Math.round(percentage)}%</span></div>
                <p className="mt-1 text-xs tabular-nums text-zinc-500">Terkumpul {formatIDR(goal.savedAmount)} <span className="text-zinc-300">/</span> Target {formatIDR(goal.targetAmount)}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200/70" role="progressbar" aria-label={`Kemajuan target ${goal.name}`} aria-valuenow={Math.round(percentage)} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-[width] duration-700" style={{ width: `${percentage}%` }} /></div>
                <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-zinc-500">
                  <span>{goal.savedAmount >= goal.targetAmount ? "Target tercapai" : `Kurang ${formatIDR(goal.targetAmount - goal.savedAmount)}`}</span>
                  {daysLeft !== null && <span>{daysLeft < 0 ? `Tenggat lewat ${Math.abs(daysLeft)} hari` : daysLeft === 0 ? "Tenggat hari ini" : `${daysLeft} hari menuju tenggat`}</span>}
                </div>
                {goal.savedAmount < goal.targetAmount && <SavingContributionForm goalId={goal.id} />}
              </div>
            );
          })}
          {!goals.length && <div className="rounded-xl border border-dashed border-violet-200 bg-violet-50/40 px-4 py-5 text-center"><p className="text-sm font-medium text-zinc-700">Belum ada target tabungan</p><p className="mt-1 text-xs text-zinc-500">Buat target di atas agar progres menabung terlihat di sini.</p></div>}
        </div>
        </div>
      </article>
    </div>
    </div>
  );
}

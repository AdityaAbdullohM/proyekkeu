import { PlanningTools } from "@/components/planning-tools";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PlanningPage() {
  const user = await requireUser();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const [budgets, goals, expenses] = await Promise.all([
    prisma.budget.findMany({ where: { userId: user.id, month: monthStart }, orderBy: { category: "asc" } }),
    prisma.savingGoal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.personalTransaction.findMany({ where: { userId: user.id, type: "EXPENSE", date: { gte: monthStart, lt: nextMonth } }, select: { amount: true, category: true } }),
  ]);
  const byCategory = new Map<string, number>();
  const countByCategory = new Map<string, number>();
  for (const expense of expenses) {
    byCategory.set(expense.category, (byCategory.get(expense.category) ?? 0) + expense.amount.toNumber());
    countByCategory.set(expense.category, (countByCategory.get(expense.category) ?? 0) + 1);
  }
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const budgetDisplay = budgets.map((budget) => {
    const spent = byCategory.get(budget.category) ?? 0;
    const count = countByCategory.get(budget.category) ?? 0;
    return { category: budget.category, amount: budget.amount.toNumber(), spent, projected: now.getDate() >= 5 && count >= 3 ? (spent / now.getDate()) * daysInMonth : null };
  });
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(now);
  return <main className="mx-auto min-h-screen max-w-7xl px-4 pb-28 sm:px-8">
    <div className="mb-6"><p className="text-sm text-zinc-500">Perencanaan · {monthLabel}</p><h1 className="mt-1 text-2xl font-semibold text-zinc-900">Anggaran & tabungan</h1><p className="mt-1 text-sm text-zinc-500">Tetapkan batas pengeluaran dan pantau target simpanan.</p></div>
    <PlanningTools budgets={budgetDisplay} goals={goals.map((goal) => ({ id: goal.id, name: goal.name, targetAmount: goal.targetAmount.toNumber(), savedAmount: goal.savedAmount.toNumber(), deadline: goal.deadline?.toISOString() ?? null }))} />
  </main>;
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { EXPENSE_CATEGORIES } from "@/lib/transaction-categories";

const positiveAmount = z.coerce.number().positive().finite().max(9999999999.99);

export async function saveBudget(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const category = z.string().trim().min(1).max(60).safeParse(formData.get("category"));
  const amount = positiveAmount.safeParse(formData.get("amount"));
  const monthValue = z.string().regex(/^\d{4}-\d{2}$/).safeParse(formData.get("month"));
  if (!category.success || !amount.success || !monthValue.success) {
    return { error: "Periksa kategori, nominal, dan bulan anggaran." };
  }
  if (!(EXPENSE_CATEGORIES as readonly string[]).includes(category.data)) {
    return { error: "Pilih kategori pengeluaran yang tersedia." };
  }

  const user = await requireUser();
  const [year, month] = monthValue.data.split("-").map(Number);
  const monthStart = new Date(year, month - 1, 1);
  await prisma.budget.upsert({
    where: {
      userId_category_month: {
        userId: user.id,
        category: category.data,
        month: monthStart,
      },
    },
    create: { userId: user.id, category: category.data, amount: amount.data, month: monthStart },
    update: { amount: amount.data },
  });
  revalidatePath("/dashboard");
  return { success: "Anggaran berhasil disimpan." };
}

export async function saveSavingGoal(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const name = z.string().trim().min(2).max(80).safeParse(formData.get("name"));
  const targetAmount = positiveAmount.safeParse(formData.get("targetAmount"));
  const savedAmount = z.coerce.number().nonnegative().finite().safeParse(formData.get("savedAmount") || 0);
  const deadlineValue = z.string().safeParse(formData.get("deadline"));
  if (!name.success || !targetAmount.success || !savedAmount.success) {
    return { error: "Periksa kembali data target tabungan." };
  }

  const user = await requireUser();
  await prisma.savingGoal.create({
    data: {
      userId: user.id,
      name: name.data,
      targetAmount: targetAmount.data,
      savedAmount: savedAmount.data,
      deadline: deadlineValue.success && deadlineValue.data
        ? new Date(`${deadlineValue.data}T00:00:00`)
        : null,
    },
  });
  revalidatePath("/dashboard");
  return { success: "Target tabungan berhasil ditambahkan." };
}

export async function addSavingContribution(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const goalId = z.string().uuid().safeParse(formData.get("goalId"));
  const amount = positiveAmount.safeParse(formData.get("amount"));
  if (!goalId.success || !amount.success) return { error: "Masukkan nominal setoran yang valid." };

  const user = await requireUser();
  const updated = await prisma.savingGoal.updateMany({
    where: { id: goalId.data, userId: user.id },
    data: { savedAmount: { increment: amount.data } },
  });
  if (!updated.count) return { error: "Target tabungan tidak ditemukan." };

  revalidatePath("/dashboard");
  return { success: "Setoran berhasil dicatat." };
}


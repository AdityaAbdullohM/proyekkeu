"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";
import { categoriesByType } from "@/lib/transaction-categories";

const amountSchema = z
  .coerce
  .number()
  .positive()
  .finite()
  .max(9999999999.99)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7);

const transactionSchema = z.object({
  amount: amountSchema,
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.string().trim().min(1).max(60),
  description: z.string().trim().max(240).optional(),
  date: z.coerce.date(),
});

function readTransaction(formData: FormData) {
  const parsed = transactionSchema.safeParse({
    amount: formData.get("amount"),
    type: formData.get("type"),
    category: formData.get("category"),
    description: formData.get("description") || undefined,
    date: formData.get("date") || new Date(),
  });
  if (!parsed.success) return parsed;
  const allowed = categoriesByType(parsed.data.type) as readonly string[];
  if (!allowed.includes(parsed.data.category)) {
    return {
      success: false,
      error: "Kategori tidak sesuai dengan jenis transaksi.",
    } as const;
  }
  return parsed;
}

export async function createPersonalTransaction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = readTransaction(formData);
  if (!parsed.success) return { error: "Periksa kembali data transaksi Anda." };

  const user = await requireUser();
  await prisma.$transaction(async (tx) => {
    await tx.personalTransaction.create({
      data: { ...parsed.data, userId: user.id },
    });
  });
  revalidatePath("/dashboard");
  return { success: "Transaksi berhasil ditambahkan." };
}

export async function updatePersonalTransaction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = z.string().uuid().safeParse(formData.get("id"));
  const parsed = readTransaction(formData);
  if (!id.success || !parsed.success) {
    return { error: "Data transaksi tidak valid." };
  }

  const user = await requireUser();
  const result = await prisma.$transaction(async (tx) => {
    return tx.personalTransaction.updateMany({
      where: { id: id.data, userId: user.id },
      data: parsed.data,
    });
  });
  if (result.count !== 1) return { error: "Transaksi tidak ditemukan." };
  revalidatePath("/dashboard");
  return { success: "Transaksi berhasil diperbarui." };
}

export async function deletePersonalTransaction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "Data transaksi tidak valid." };

  const user = await requireUser();
  const result = await prisma.$transaction(async (tx) => {
    return tx.personalTransaction.deleteMany({
      where: { id: id.data, userId: user.id },
    });
  });
  if (result.count !== 1) return { error: "Transaksi tidak ditemukan." };
  return { success: "Transaksi berhasil dihapus." };
}

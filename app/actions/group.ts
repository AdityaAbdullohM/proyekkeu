"use server";

import { randomInt, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";
import { calculateGroupBalances as calculateTransfers } from "@/lib/split-algorithm";
import { decimalToCents } from "@/lib/format";
import { getGroupTransfers } from "@/lib/groups";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/utils/supabase/server";

const groupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).optional(),
});

export async function createGroup(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = groupSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return { error: "Nama grup wajib diisi (2–80 karakter)." };

  const user = await requireUser();
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let createdGroupId = "";
  let inviteCode = "";

  for (let attempt = 0; attempt < 5; attempt += 1) {
    inviteCode = Array.from({ length: 6 }, () =>
      alphabet.charAt(randomInt(alphabet.length)),
    ).join("");
    try {
      const created = await prisma.$transaction(async (tx) => {
        const existing = await tx.group.findUnique({
          where: { inviteCode },
          select: { id: true },
        });
        if (existing) return null;

        const group = await tx.group.create({
          data: { ...parsed.data, inviteCode, createdById: user.id },
        });
        await tx.groupMember.create({
          data: { groupId: group.id, userId: user.id, role: "ADMIN" },
        });
        return group;
      });
      if (created) {
        createdGroupId = created.id;
        break;
      }
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2002" ||
        attempt === 4
      ) {
        throw error;
      }
    }
  }

  if (!createdGroupId) {
    throw new Error("Tidak berhasil membuat kode undangan unik. Silakan coba lagi.");
  }

  revalidatePath("/dashboard");
  return { success: `Grup berhasil dibuat. Kode undangan: ${inviteCode}` };
}

export async function joinGroupByCode(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const code = z
    .string()
    .trim()
    .min(6)
    .max(6)
    .regex(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]+$/i)
    .safeParse(formData.get("inviteCode"));
  if (!code.success) return { error: "Masukkan kode undangan 6 karakter yang valid." };

  const user = await requireUser();
  const group = await prisma.group.findUnique({
    where: { inviteCode: code.data.toUpperCase() },
    select: { id: true },
  });
  if (!group) return { error: "Kode undangan tidak ditemukan." };

  await prisma.$transaction(async (tx) => {
    await tx.groupMember.upsert({
      where: { userId_groupId: { userId: user.id, groupId: group.id } },
      create: { userId: user.id, groupId: group.id, role: "MEMBER" },
      update: {},
    });
  });
  revalidatePath("/dashboard");
  return { success: "Anda berhasil bergabung ke grup." };
}

function toCents(value: number) {
  return Math.round(value * 100);
}

function decimalFromCents(cents: number) {
  const whole = Math.floor(cents / 100);
  const fraction = String(cents % 100).padStart(2, "0");
  return `${whole}.${fraction}`;
}

const amountSchema = z
  .coerce
  .number()
  .positive()
  .finite()
  .max(9999999999.99)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-7);

const expenseSchema = z.object({
  groupId: z.string().uuid(),
  title: z.string().trim().min(2).max(100),
  totalAmount: amountSchema,
  splitType: z.enum(["EQUAL", "EXACT"]),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "DANA", "SHOPEEPAY", "QRIS", "OTHER"]),
  paymentAccountNumber: z.string().trim().max(64).optional(),
  participantIds: z.array(z.string().uuid()).min(1),
  date: z.coerce.date(),
}).superRefine((data, context) => {
  const accountNumber = data.paymentAccountNumber ?? "";
  if (
    data.paymentMethod === "BANK_TRANSFER" &&
    (accountNumber.length < 3 || !/^[\d -]+$/.test(accountNumber))
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Masukkan nomor rekening yang valid.",
      path: ["paymentAccountNumber"],
    });
  }
  if (
    (data.paymentMethod === "DANA" || data.paymentMethod === "SHOPEEPAY") &&
    (accountNumber.length < 8 ||
      accountNumber.length > 20 ||
      !/^\+?[\d -]+$/.test(accountNumber))
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Masukkan nomor e-wallet yang valid.",
      path: ["paymentAccountNumber"],
    });
  }
});

export async function addGroupExpense(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const participantIds = formData
    .getAll("participantIds")
    .map((value) => String(value));
  const parsed = expenseSchema.safeParse({
    groupId: formData.get("groupId"),
    title: formData.get("title"),
    totalAmount: formData.get("totalAmount"),
    splitType: formData.get("splitType"),
    paymentMethod: formData.get("paymentMethod") || "CASH",
    paymentAccountNumber: formData.get("paymentAccountNumber") ?? undefined,
    participantIds,
    date: formData.get("date") || new Date(),
  });
  if (!parsed.success) return { error: "Periksa kembali data pengeluaran." };

  const user = await requireUser();
  const qrisImageValue = formData.get("qrisImage");
  const qrisImage =
    qrisImageValue instanceof File && qrisImageValue.size > 0
      ? qrisImageValue
      : null;
  let qrisImagePath: string | null = null;

  if (parsed.data.paymentMethod === "QRIS") {
    if (!qrisImage) {
      return { error: "Pilih gambar QRIS terlebih dahulu." };
    }
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(qrisImage.type) ||
      qrisImage.size > 800_000
    ) {
      return {
        error: "Gambar QRIS harus PNG, JPG, atau WebP dengan ukuran maksimal 800 KB.",
      };
    }
  }

  const participants = [...new Set(parsed.data.participantIds)];
  if (participants.length !== parsed.data.participantIds.length) {
    return { error: "Anggota tidak boleh dipilih lebih dari sekali." };
  }

  const shares =
    parsed.data.splitType === "EQUAL"
      ? (() => {
          const totalCents = toCents(parsed.data.totalAmount);
          const base = Math.floor(totalCents / participants.length);
          const remainder = totalCents % participants.length;
          return participants.map((userId, index) => ({
            userId,
            amountCents: base + (index < remainder ? 1 : 0),
          }));
        })()
      : participants.map((userId) => {
          const rawAmount = formData.get(`amount_${userId}`);
          const amount =
            typeof rawAmount === "string" && rawAmount.trim()
              ? amountSchema.safeParse(rawAmount)
              : { success: false as const };
          return {
            userId,
            amountCents: amount.success ? toCents(amount.data) : Number.NaN,
          };
        });

  if (
    shares.some(
      (share) =>
        !Number.isSafeInteger(share.amountCents) || share.amountCents < 0,
    )
  ) {
    return { error: "Jumlah pembagian harus sama dengan total pengeluaran." };
  }
  const splitTotalCents = shares.reduce(
    (total, share) => total + share.amountCents,
    0,
  );
  if (
    !Number.isSafeInteger(splitTotalCents) ||
    splitTotalCents !== toCents(parsed.data.totalAmount)
  ) {
    return { error: "Jumlah pembagian harus sama dengan total pengeluaran." };
  }

  const supabase = await createClient();
  if (parsed.data.paymentMethod === "QRIS" && qrisImage) {
    const extension =
      qrisImage.type === "image/png"
        ? "png"
        : qrisImage.type === "image/jpeg"
          ? "jpg"
          : "webp";
    qrisImagePath = `${parsed.data.groupId}/${randomUUID()}.${extension}`;
    const { error } = await supabase.storage
      .from("group-payment-qr")
      .upload(qrisImagePath, qrisImage, {
        cacheControl: "3600",
        contentType: qrisImage.type,
        upsert: false,
      });

    if (error) {
      console.error("Failed to upload group payment QR image", error);
      return {
        error: "Gambar QRIS gagal diunggah. Pastikan penyimpanan tersedia dan coba lagi.",
      };
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      const memberships = await tx.groupMember.findMany({
        where: {
          groupId: parsed.data.groupId,
          userId: { in: [user.id, ...participants] },
        },
        select: { userId: true },
      });
      const memberIds = new Set(memberships.map((member) => member.userId));
      if (!memberIds.has(user.id) || participants.some((id) => !memberIds.has(id))) {
        throw new Error("Semua peserta harus menjadi anggota grup.");
      }

      await tx.groupExpense.create({
        data: {
          groupId: parsed.data.groupId,
          paidById: user.id,
          title: parsed.data.title,
          totalAmount: decimalFromCents(toCents(parsed.data.totalAmount)),
          splitType: parsed.data.splitType,
          paymentMethod: parsed.data.paymentMethod,
          paymentAccountNumber:
            parsed.data.paymentMethod === "BANK_TRANSFER" ||
            parsed.data.paymentMethod === "DANA" ||
            parsed.data.paymentMethod === "SHOPEEPAY"
              ? parsed.data.paymentAccountNumber
              : null,
          qrisImagePath,
          date: parsed.data.date,
          splits: {
            create: shares.map((share) => ({
              userId: share.userId,
              amountOwed: decimalFromCents(share.amountCents),
            })),
          },
        },
      });
    });
  } catch (error) {
    console.error("Failed to save group expense", error);
    if (qrisImagePath) {
      const { error: cleanupError } = await supabase.storage
        .from("group-payment-qr")
        .remove([qrisImagePath]);
      if (cleanupError) {
        console.error("Failed to remove orphaned group payment QR image", cleanupError);
      }
    }
    return {
      error: error instanceof Error && error.message === "Semua peserta harus menjadi anggota grup."
        ? error.message
        : "Pengeluaran belum dapat disimpan. Periksa data dan coba lagi.",
    };
  }

  revalidatePath(`/groups/${parsed.data.groupId}`);
  revalidatePath("/dashboard");
  return { success: "Pengeluaran patungan berhasil ditambahkan." };
}

export async function calculateGroupBalances(groupId: string) {
  const parsedId = z.string().uuid().parse(groupId);
  const user = await requireUser();
  const membership = await prisma.groupMember.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: parsedId } },
    select: { id: true },
  });
  if (!membership) throw new Error("Anda bukan anggota grup ini.");
  return getGroupTransfers(parsedId);
}

const settlementSchema = z.object({
  groupId: z.string().uuid(),
  receiverId: z.string().uuid(),
  amountCents: z.coerce.number().int().positive().safe(),
});

export async function settleDebt(formData: FormData) {
  const parsed = settlementSchema.parse({
    groupId: formData.get("groupId"),
    receiverId: formData.get("receiverId"),
    amountCents: formData.get("amountCents"),
  });
  const user = await requireUser();
  const amountCents = parsed.amountCents;
  if (amountCents <= 0) throw new Error("Jumlah pelunasan tidak valid.");

  await prisma.$transaction(async (tx) => {
    const memberships = await tx.groupMember.findMany({
      where: {
        groupId: parsed.groupId,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    const membershipIds = new Set(memberships.map(({ userId }) => userId));
    if (!membershipIds.has(user.id) || !membershipIds.has(parsed.receiverId)) {
      throw new Error("Pihak pelunasan harus merupakan anggota grup.");
    }

    const [expenses, settlements] = await Promise.all([
      tx.groupExpense.findMany({
        where: { groupId: parsed.groupId },
        select: {
          paidById: true,
          totalAmount: true,
          splits: { select: { userId: true, amountOwed: true } },
        },
      }),
      tx.settlement.findMany({
        where: { groupId: parsed.groupId },
        select: { payerId: true, receiverId: true, amount: true },
      }),
    ]);
    const transfers = calculateTransfers({
      members: memberships.map(({ user }) => user),
      expenses: expenses.map((expense) => ({
        paidById: expense.paidById,
        totalCents: decimalToCents(expense.totalAmount),
        shares: expense.splits.map((split) => ({
          userId: split.userId,
          amountCents: decimalToCents(split.amountOwed),
        })),
      })),
      settlements: settlements.map((settlement) => ({
        payerId: settlement.payerId,
        receiverId: settlement.receiverId,
        amountCents: decimalToCents(settlement.amount),
      })),
    });
    const debt = transfers.find(
      (transfer) =>
        transfer.payerId === user.id &&
        transfer.receiverId === parsed.receiverId,
    );
    if (!debt || amountCents > debt.amountCents) {
      throw new Error("Jumlah pelunasan melebihi utang yang tercatat.");
    }

    await tx.settlement.create({
      data: {
        groupId: parsed.groupId,
        payerId: user.id,
        receiverId: parsed.receiverId,
        amount: new Prisma.Decimal(decimalFromCents(amountCents)),
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/groups/${parsed.groupId}`);
  revalidatePath("/dashboard");
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import type { ActionState } from "@/lib/action-state";
import { prisma } from "@/lib/prisma";

export async function setUserStatus(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = z.string().uuid().safeParse(formData.get("userId"));
  const isActive = z.enum(["true", "false"]).safeParse(formData.get("isActive"));
  if (!id.success || !isActive.success) return { error: "Permintaan tidak valid." };

  const actor = await requireAdmin();
  if (actor.id === id.data) return { error: "Anda tidak dapat menonaktifkan akun sendiri." };
  const target = await prisma.user.findUnique({ where: { id: id.data }, select: { email: true } });
  if (!target) return { error: "Pengguna tidak ditemukan." };
  const active = isActive.data === "true";
  await prisma.$transaction([
    prisma.user.update({ where: { id: id.data }, data: { isActive: active } }),
    prisma.adminAuditLog.create({
      data: {
        actorId: actor.id,
        action: active ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        targetId: id.data,
        detail: target.email,
      },
    }),
  ]);
  revalidatePath("/admin");
  return { success: active ? "Pengguna berhasil diaktifkan." : "Pengguna berhasil dinonaktifkan." };
}

export async function setUserRole(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = z.string().uuid().safeParse(formData.get("userId"));
  const role = z.enum(["USER", "ADMIN"]).safeParse(formData.get("role"));
  if (!id.success || !role.success) return { error: "Permintaan tidak valid." };

  const actor = await requireAdmin();
  if (actor.id === id.data) return { error: "Peran akun Anda sendiri tidak dapat diubah di sini." };
  const target = await prisma.user.findUnique({ where: { id: id.data }, select: { email: true } });
  if (!target) return { error: "Pengguna tidak ditemukan." };
  await prisma.$transaction([
    prisma.user.update({ where: { id: id.data }, data: { role: role.data } }),
    prisma.adminAuditLog.create({
      data: {
        actorId: actor.id,
        action: "USER_ROLE_CHANGED",
        targetId: id.data,
        detail: `${target.email}:${role.data}`,
      },
    }),
  ]);
  revalidatePath("/admin");
  return { success: `Peran pengguna diubah menjadi ${role.data === "ADMIN" ? "Admin" : "Pengguna"}.` };
}


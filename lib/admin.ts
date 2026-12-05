import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;

  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  return adminEmails.includes(email.trim().toLowerCase());
}

export async function requireAdmin() {
  const user = await requireUser();
  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true, isActive: true },
  });
  if (isAdminEmail(user.email) && profile?.role !== "ADMIN") {
    await prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    });
  }
  const isDatabaseAdmin = profile?.role === "ADMIN";
  if (!isDatabaseAdmin && !isAdminEmail(user.email)) redirect("/dashboard");
  if (profile?.isActive === false) redirect("/dashboard");
  return user;
}

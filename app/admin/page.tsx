import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CreditCard,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { AdminUsers, type AdminUser } from "@/components/admin-users";
import { SignOutButton } from "@/components/sign-out-button";
import { requireAdmin } from "@/lib/admin";
import { getProfileAvatarUrls } from "@/lib/profile";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authUser = await requireAdmin();
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      createdAt: true,
      role: true,
      isActive: true,
      _count: { select: { personalTransactions: true, memberships: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const [groups, auditLogs, inactiveCount] = await Promise.all([
    prisma.group.findMany({
      select: {
        id: true,
        name: true,
        inviteCode: true,
        createdAt: true,
        _count: { select: { members: true, expenses: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.user.count({ where: { isActive: false } }),
  ]);
  const adminProfile = users.find((user) => user.id === authUser.id);
  const accountName =
    adminProfile?.name ??
    authUser.user_metadata?.full_name ??
    authUser.email?.split("@")[0] ??
    "Admin";
  const avatarUrls = [
    ...new Set([
      ...getProfileAvatarUrls({ avatar_url: adminProfile?.avatarUrl }),
      ...getProfileAvatarUrls(authUser.user_metadata),
    ]),
  ];

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const totalTransactions = users.reduce(
    (total, user) => total + user._count.personalTransactions,
    0,
  );
  const totalMemberships = users.reduce(
    (total, user) => total + user._count.memberships,
    0,
  );
  const newUsersThisMonth = users.filter(
    (user) => user.createdAt >= startOfMonth,
  ).length;

  const adminUsers: AdminUser[] = users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    registeredAt: new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(user.createdAt),
    transactionCount: user._count.personalTransactions,
    groupCount: user._count.memberships,
    role: user.role,
    isActive: user.isActive,
  }));

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 pb-16 pt-6 sm:px-8">
      <header className="motion-in mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white/85 px-4 py-3 shadow-card backdrop-blur sm:px-5">
        <Link
          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 hover:text-blue-800"
          href="/dashboard"
        >
          <ArrowLeft size={16} /> Kembali
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:inline-flex">
            <ShieldCheck size={14} /> Admin
          </span>
          <AccountBadge
            avatarUrls={avatarUrls}
            email={authUser.email ?? ""}
            name={accountName}
          />
          <SignOutButton />
        </div>
      </header>

      <section>
        <div className="motion-in motion-delay-1 mb-8 flex flex-col justify-between gap-5 rounded-3xl border border-emerald-100 bg-gradient-to-br from-white/90 to-emerald-50/70 p-6 shadow-card sm:flex-row sm:items-end sm:p-8">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
              RuangSaldo · Administrasi
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
              Pusat pengguna
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-500">
              Pantau aktivitas akun dan keanggotaan komunitas dalam satu
              tampilan.
            </p>
          </div>
          <p className="text-sm text-zinc-500">
            Diperbarui{" "}
            {new Intl.DateTimeFormat("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date())}
          </p>
        </div>

        <div className="motion-in motion-delay-2 mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="motion-card rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-500">Total pengguna</p>
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <UsersRound size={18} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950">
              {users.length.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Akun terdaftar</p>
          </article>

          <article className="motion-card rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-500">Pengguna baru</p>
              <span className="rounded-xl bg-sky-50 p-2.5 text-sky-700">
                <ArrowUpRight size={18} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950">
              {newUsersThisMonth.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Bergabung bulan ini</p>
          </article>

          <article className="motion-card rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-500">
                Total transaksi
              </p>
              <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <CreditCard size={18} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950">
              {totalTransactions.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Transaksi pribadi tercatat
            </p>
          </article>

          <article className="motion-card rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-500">
                Keanggotaan grup
              </p>
              <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                <UsersRound size={18} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950">
              {totalMemberships.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Total keanggotaan pengguna
            </p>
          </article>
        </div>

        <div className="motion-in motion-delay-3"><AdminUsers users={adminUsers} /></div>

        <div className="motion-in motion-delay-4 mt-8 grid gap-6 lg:grid-cols-2">
          <section className="motion-card rounded-2xl border border-zinc-200 bg-white shadow-card">
            <div className="border-b border-zinc-100 px-6 py-5">
              <h2 className="font-semibold text-zinc-950">Grup terbaru</h2>
              <p className="mt-1 text-sm text-zinc-500">{groups.length} grup ditampilkan</p>
            </div>
            <div className="divide-y divide-zinc-100">
              {groups.map((group) => (
                <div className="flex items-center justify-between gap-4 px-6 py-4" key={group.id}>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-900">{group.name}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {group._count.members} anggota · {group._count.expenses} pengeluaran
                    </p>
                  </div>
                  <code className="rounded-md bg-zinc-100 px-2 py-1 text-xs text-zinc-600">
                    {group.inviteCode}
                  </code>
                </div>
              ))}
              {!groups.length && (
                <p className="px-6 py-10 text-center text-sm text-zinc-500">Belum ada grup.</p>
              )}
            </div>
          </section>

          <section className="motion-card rounded-2xl border border-zinc-200 bg-white shadow-card">
            <div className="border-b border-zinc-100 px-6 py-5">
              <h2 className="font-semibold text-zinc-950">Audit aktivitas admin</h2>
              <p className="mt-1 text-sm text-zinc-500">
                {inactiveCount} akun saat ini nonaktif
              </p>
            </div>
            <div className="divide-y divide-zinc-100">
              {auditLogs.map((log) => (
                <div className="px-6 py-4" key={log.id}>
                  <p className="text-sm font-medium text-zinc-800">{log.action}</p>
                  <p className="mt-1 truncate text-xs text-zinc-500">
                    {log.detail ?? "Tanpa detail"} ·{" "}
                    {new Intl.DateTimeFormat("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(log.createdAt)}
                  </p>
                </div>
              ))}
              {!auditLogs.length && (
                <p className="px-6 py-10 text-center text-sm text-zinc-500">
                  Belum ada aktivitas admin.
                </p>
              )}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

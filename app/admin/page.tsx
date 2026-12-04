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
      _count: { select: { personalTransactions: true, memberships: true } },
    },
    orderBy: { createdAt: "desc" },
  });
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
  }));

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 pb-16 pt-6 sm:px-8">
      <header className="mb-10 flex items-center justify-between border-b border-zinc-200 pb-5">
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 transition hover:text-zinc-950"
          href="/dashboard"
        >
          <ArrowLeft size={16} /> Kembali ke dashboard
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
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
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

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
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

          <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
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

          <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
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

          <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card">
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

        <AdminUsers users={adminUsers} />
      </section>
    </main>
  );
}

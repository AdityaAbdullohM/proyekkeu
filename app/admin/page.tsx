import Link from "next/link";
import { ArrowLeft, UsersRound } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      _count: { select: { personalTransactions: true, memberships: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 pb-16 pt-6 sm:px-8">
      <header className="mb-9 flex items-center justify-between border-b border-zinc-200 pb-5">
        <Link
          className="inline-flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-950"
          href="/dashboard"
        >
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <SignOutButton />
      </header>

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-zinc-500">
              Administrasi
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
              Data pengguna
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Daftar akun yang sudah terdaftar di RuangSaldo.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-600">
            <UsersRound size={16} />
            {users.length} pengguna
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Nama</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Terdaftar</th>
                  <th className="px-5 py-3 text-right font-medium">Transaksi</th>
                  <th className="px-5 py-3 text-right font-medium">Keanggotaan grup</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-4 font-medium text-zinc-900">
                      {user.name || "—"}
                    </td>
                    <td className="px-5 py-4 text-zinc-600">{user.email}</td>
                    <td className="px-5 py-4 text-zinc-600">
                      {new Intl.DateTimeFormat("id-ID", {
                        dateStyle: "medium",
                      }).format(user.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums text-zinc-600">
                      {user._count.personalTransactions}
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums text-zinc-600">
                      {user._count.memberships}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td className="px-5 py-10 text-center text-zinc-500" colSpan={5}>
                      Belum ada pengguna terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}

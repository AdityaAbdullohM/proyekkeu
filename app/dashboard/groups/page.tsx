import Link from "next/link";
import { ArrowUpRightFromSquare, UsersRound } from "lucide-react";
import { GroupForms } from "@/components/group-forms";
import { requireUser } from "@/lib/auth";
import { formatIDR } from "@/lib/format";
import { getGroupTransfers } from "@/lib/groups";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function GroupsPage() {
  const user = await requireUser();
  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    include: { group: { select: { id: true, name: true, description: true, inviteCode: true, _count: { select: { members: true } } } } },
    orderBy: { group: { createdAt: "desc" } },
  });
  const groups = await Promise.all(memberships.map(async ({ group }) => ({ group, transfers: await getGroupTransfers(group.id) })));
  const outstanding = groups.flatMap(({ group, transfers }) => transfers.filter((transfer) => transfer.payerId === user.id || transfer.receiverId === user.id).map((transfer) => ({ ...transfer, groupId: group.id, groupName: group.name })));
  return <main className="mx-auto min-h-screen max-w-7xl px-4 pb-28 sm:px-8">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-zinc-500">Keuangan bersama</p><h1 className="mt-1 text-2xl font-semibold text-zinc-900">Grup patungan</h1><p className="mt-1 text-sm text-zinc-500">Pengeluaran bersama dan saldo antaranggota.</p></div><GroupForms /></div>
    <section className="mb-5 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
      <h2 className="text-base font-semibold text-zinc-900">Saldo yang perlu diselesaikan</h2>
      {outstanding.length ? <ul className="mt-3 divide-y divide-zinc-100">{outstanding.map((transfer, index) => <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={`${transfer.groupId}-${transfer.payerId}-${transfer.receiverId}-${index}`}><span className="min-w-0"><span className="block truncate text-sm font-medium text-zinc-800">{transfer.payerId === user.id ? `Kamu berutang ke ${transfer.receiverName}` : `${transfer.payerName} berutang ke kamu`}</span><span className="text-xs text-zinc-500">{transfer.groupName}</span></span><span className="font-semibold tabular-nums text-zinc-900">{formatIDR(transfer.amountCents / 100)}</span><Link className="text-sm font-medium text-emerald-800 hover:underline" href={`/groups/${transfer.groupId}`}>Buka grup</Link></li>)}</ul> : <p className="mt-2 text-sm text-zinc-500">Tidak ada saldo tertunda di grupmu.</p>}
    </section>
    <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"><h2 className="mb-3 text-base font-semibold text-zinc-900">Grup saya</h2>
      {memberships.length ? <ul className="divide-y divide-zinc-100">{memberships.map(({ group }) => <li className="flex items-center justify-between gap-4 py-4" key={group.id}><span className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-sm font-semibold text-emerald-800"><UsersRound size={18} /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-zinc-900">{group.name}</span><span className="mt-1 block truncate text-xs text-zinc-500">{group.description || `${group._count.members} anggota`} · Kode {group.inviteCode}</span></span></span><Link aria-label={`Buka grup ${group.name}`} className="shrink-0 rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900" href={`/groups/${group.id}`}><ArrowUpRightFromSquare size={17} /></Link></li>)}</ul> : <p className="py-8 text-center text-sm text-zinc-500">Belum ada grup. Buat grup atau bergabung dengan kode undangan.</p>}
    </section>
  </main>;
}

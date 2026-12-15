import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ArrowUpRightFromSquare, CircleCheck, UsersRound, WalletCards } from "lucide-react";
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
  const outstanding = groups.flatMap(({ group, transfers }) => transfers
    .filter((transfer) => transfer.payerId === user.id || transfer.receiverId === user.id)
    .map((transfer) => ({ ...transfer, groupId: group.id, groupName: group.name })));
  const owedByMe = outstanding.filter((transfer) => transfer.payerId === user.id).reduce((sum, transfer) => sum + transfer.amountCents, 0);
  const owedToMe = outstanding.filter((transfer) => transfer.receiverId === user.id).reduce((sum, transfer) => sum + transfer.amountCents, 0);
  const groupColors = ["bg-indigo-100 text-indigo-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-700", "bg-pink-100 text-pink-700"];

  return <main className="dashboard-enter mx-auto min-h-screen max-w-7xl px-4 pb-28 sm:px-8">
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-indigo-900/5 bg-gradient-to-br from-indigo-50 via-white to-emerald-50 p-5 shadow-sm shadow-indigo-900/[0.025] sm:p-7">
      <div><p className="text-xs font-semibold uppercase tracking-[0.15em] text-indigo-700">Keuangan bersama</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-zinc-950 sm:text-4xl">Grup patungan</h1><p className="mt-2 text-sm text-zinc-500">Atur pengeluaran dan bereskan saldo bersama.</p></div>
      <GroupForms />
    </header>

    <section aria-label="Ringkasan grup" className="mb-6 grid gap-3 sm:grid-cols-3">
      <article className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-indigo-800">Grup diikuti</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-indigo-700 shadow-sm"><UsersRound size={17} /></span></div><p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">{memberships.length}</p><p className="mt-1 text-xs text-zinc-500">Ruang keuangan bersama</p></article>
      <article className="rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-orange-800">Perlu dibayar</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-orange-700 shadow-sm"><ArrowUpRight size={17} /></span></div><p className="mt-3 break-words text-xl font-semibold tracking-tight text-zinc-900">{formatIDR(owedByMe / 100)}</p><p className="mt-1 text-xs text-zinc-500">Total utangmu di semua grup</p></article>
      <article className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-emerald-800">Akan diterima</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-emerald-700 shadow-sm"><ArrowDownLeft size={17} /></span></div><p className="mt-3 break-words text-xl font-semibold tracking-tight text-zinc-900">{formatIDR(owedToMe / 100)}</p><p className="mt-1 text-xs text-zinc-500">Total piutangmu di semua grup</p></article>
    </section>

    <section className="mb-6 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm shadow-zinc-900/[0.025]">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 sm:px-6"><div><h2 className="text-base font-semibold text-zinc-900">Saldo antaranggota</h2><p className="mt-1 text-xs text-zinc-500">Pembayaran yang masih perlu dibereskan.</p></div><span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-zinc-600">{outstanding.length}</span></div>
      {outstanding.length ? <ul className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4">{outstanding.map((transfer, index) => <li className="flex min-w-0 items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50/70 p-3.5 transition hover:border-indigo-100 hover:bg-indigo-50/40" key={`${transfer.groupId}-${transfer.payerId}-${transfer.receiverId}-${index}`}><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${transfer.payerId === user.id ? "bg-orange-100 text-orange-700" : "bg-emerald-100 text-emerald-700"}`}>{transfer.payerId === user.id ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-zinc-800">{transfer.payerId === user.id ? `Kamu berutang ke ${transfer.receiverName}` : `${transfer.payerName} berutang ke kamu`}</span><span className="mt-0.5 block truncate text-xs text-zinc-500">{transfer.groupName}</span></span><span className="shrink-0 text-right"><span className="block text-sm font-semibold tabular-nums text-zinc-900">{formatIDR(transfer.amountCents / 100)}</span><Link className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:text-indigo-900" href={`/groups/${transfer.groupId}`}>Lihat grup <ArrowUpRightFromSquare size={12} /></Link></span></li>)}</ul> : <div className="flex items-center gap-3 px-5 py-5 sm:px-6"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><CircleCheck size={19} /></span><div><p className="text-sm font-semibold text-zinc-800">Semua saldo sudah beres</p><p className="mt-0.5 text-xs text-zinc-500">Belum ada pembayaran tertunda di grupmu.</p></div></div>}
    </section>

    <section>
      <div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-xl font-semibold tracking-tight text-zinc-900">Grup saya</h2><p className="mt-1 text-sm text-zinc-500">Ruang yang kamu ikuti dan kelola.</p></div><span className="text-xs font-medium text-zinc-400">{memberships.length} grup</span></div>
      {memberships.length ? <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{memberships.map(({ group }, index) => <li className="group rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm shadow-zinc-900/[0.025] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-950/[0.05] sm:p-5" key={group.id}><div className="flex items-start justify-between gap-3"><span className={`grid h-11 w-11 place-items-center rounded-xl ${groupColors[index % groupColors.length]}`}><UsersRound size={19} /></span><span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-600">{group._count.members} anggota</span></div><h3 className="mt-4 truncate text-base font-semibold text-zinc-900">{group.name}</h3><p className="mt-1 min-h-10 text-sm leading-5 text-zinc-500">{group.description || "Ruang untuk mengelola pengeluaran bersama."}</p><div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3"><span className="min-w-0 truncate text-xs text-zinc-500">Kode <span className="font-mono font-semibold tracking-wider text-indigo-700">{group.inviteCode}</span></span><Link aria-label={`Buka grup ${group.name}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 transition group-hover:bg-indigo-100" href={`/groups/${group.id}`}>Buka grup <ArrowUpRightFromSquare size={14} /></Link></div></li>)}</ul> : <div className="flex flex-col items-center rounded-2xl border border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-white px-5 py-8 text-center"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-indigo-700 shadow-sm"><WalletCards size={21} /></span><h3 className="mt-3 text-sm font-semibold text-zinc-800">Belum ada grup patungan</h3><p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">Buat grup baru untuk mulai mencatat pengeluaran bersama, atau bergabung dengan kode undangan.</p></div>}
    </section>
  </main>;
}

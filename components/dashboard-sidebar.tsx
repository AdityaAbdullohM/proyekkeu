"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ChartNoAxesCombined, HandCoins, LayoutDashboard, PiggyBank, ReceiptText } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/dashboard/transactions", label: "Transaksi", icon: ReceiptText },
  { href: "/dashboard/planning", label: "Anggaran & tabungan", icon: PiggyBank },
  { href: "/dashboard/reports", label: "Laporan", icon: ChartNoAxesCombined },
  { href: "/dashboard/groups", label: "Grup patungan", icon: HandCoins },
];

export function DashboardSidebar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const activeHref = items.find((item) => item.href === pathname)?.href ?? "/dashboard";

  return (
    <>
      <aside aria-label="Navigasi dashboard" className="dashboard-sidebar-rail fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 lg:block">
        {open && <nav className="dashboard-enter absolute right-full top-1/2 mr-2 w-48 -translate-y-1/2 rounded-2xl border border-white/80 bg-white/75 p-2 shadow-xl shadow-zinc-900/10 backdrop-blur-xl">
          <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Navigasi</p>
          <ul className="space-y-1">
            {items.map(({ href, label, icon: Icon }) => <li key={href}><a aria-current={activeHref === href ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${activeHref === href ? "bg-emerald-950 font-medium text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"}`} href={href} onClick={() => setOpen(false)}><Icon size={16} strokeWidth={1.8} />{label}</a></li>)}
          </ul>
        </nav>}
        <div className="flex flex-col gap-1 rounded-2xl border border-white/80 bg-white/65 p-1.5 shadow-lg shadow-zinc-900/10 backdrop-blur-xl transition duration-300 hover:bg-white/85">
          {items.map(({ href, label, icon: Icon }) => <a key={href} aria-label={label} aria-current={activeHref === href ? "page" : undefined} className={`group grid h-9 w-9 place-items-center rounded-lg transition-colors ${activeHref === href ? "sidebar-active bg-emerald-950 text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"}`} href={href} onClick={() => setOpen(false)} title={label}><Icon className="transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3" size={17} strokeWidth={1.8} /></a>)}
          <span className="my-0.5 border-t border-zinc-200" />
          <button aria-expanded={open} aria-label={open ? "Tutup navigasi" : "Buka navigasi"} className="grid h-9 w-9 place-items-center rounded-lg text-[10px] font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900" onClick={() => setOpen((value) => !value)} type="button">{open ? "×" : "···"}</button>
        </div>
      </aside>
      <nav aria-label="Navigasi dashboard" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-2xl border border-white/80 bg-white/70 p-1.5 shadow-lg shadow-zinc-900/10 backdrop-blur-xl lg:hidden">
        <ul className="flex w-full items-center justify-around gap-1">{items.map(({ href, label, icon: Icon }) => <li className="min-w-0 flex-1" key={href}><a aria-label={label} aria-current={activeHref === href ? "page" : undefined} className={`mx-auto flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-1.5 text-[11px] font-medium transition-colors ${activeHref === href ? "bg-emerald-950 text-white" : "text-zinc-600 hover:bg-zinc-100"}`} href={href}><Icon className="shrink-0" size={17} strokeWidth={1.8} /><span className={activeHref === href ? "truncate" : "sr-only"}>{label}</span></a></li>)}</ul>
      </nav>
    </>
  );
}

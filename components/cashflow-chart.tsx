"use client";

import { useMemo, useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatIDR } from "@/lib/format";

export type CashflowEntry = { date: string; type: "INCOME" | "EXPENSE"; amount: number };

export function CashflowChart({ entries }: { entries: CashflowEntry[] }) {
  const [range, setRange] = useState<"30d" | "6m">("30d");
  const chartData = useMemo(() => {
    const endKey = dateKeyInJakarta(new Date());
    const [year, month, day] = endKey.split("-").map(Number);
    const buckets = new Map<string, { date: string; income: number; expense: number }>();
    const rangeStartKey = new Date(Date.UTC(year, month - 1, day - 29)).toISOString().slice(0, 10);
    if (range === "30d") {
      for (let offset = 29; offset >= 0; offset--) {
        const date = new Date(Date.UTC(year, month - 1, day - offset));
        const key = weekStartKey(date.toISOString().slice(0, 10));
        buckets.set(key, { date: key, income: 0, expense: 0 });
      }
    } else {
      for (let offset = 5; offset >= 0; offset--) {
        const date = new Date(Date.UTC(year, month - 1 - offset, 1));
        const key = date.toISOString().slice(0, 7);
        buckets.set(key, { date: key, income: 0, expense: 0 });
      }
    }
    for (const entry of entries) {
      const parsedDate = new Date(entry.date);
      if (Number.isNaN(parsedDate.getTime())) continue;
      const dayKey = dateKeyInJakarta(parsedDate);
      const monthStartKey = `${buckets.keys().next().value as string}-01`;
      if (dayKey < (range === "30d" ? rangeStartKey : monthStartKey) || dayKey > endKey) continue;
      const key = range === "30d" ? weekStartKey(dayKey) : dayKey.slice(0, 7);
      const bucket = buckets.get(key);
      if (bucket) bucket[entry.type === "INCOME" ? "income" : "expense"] += entry.amount;
    }
    return [...buckets.values()];
  }, [entries, range]);

  const label = (rawValue: unknown) => {
    if (typeof rawValue !== "string") return "";
    if (range === "30d" && /^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
      const date = new Date(`${rawValue}T12:00:00Z`);
      if (!Number.isNaN(date.getTime())) {
        return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }).format(date);
      }
    }
    if (range === "6m" && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawValue)) {
      const [year, month] = rawValue.split("-").map(Number);
      const date = new Date(Date.UTC(year, month - 1, 1, 12));
      if (!Number.isNaN(date.getTime())) {
        return new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "Asia/Jakarta" }).format(date);
      }
    }
    return rawValue;
  };

  return <div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-base font-semibold text-zinc-900">Arus kas</h2><p className="mt-1 text-sm text-zinc-500">{range === "30d" ? "Total per minggu · 30 hari terakhir" : "Total per bulan · 6 bulan terakhir"}</p></div>
      <div className="inline-flex rounded-xl border border-emerald-100 bg-emerald-50/70 p-1" aria-label="Rentang grafik">
        {([ ["30d", "30 hari"], ["6m", "6 bulan"] ] as const).map(([value, title]) => <button key={value} type="button" onClick={() => setRange(value)} aria-pressed={range === value} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${range === value ? "bg-gradient-to-r from-emerald-700 to-teal-600 text-white shadow-sm" : "text-zinc-500 hover:bg-white hover:text-emerald-800"}`}>{title}</button>)}
      </div>
    </div>
    {!chartData.some(point => point.income > 0 || point.expense > 0) ? <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50/70 via-white to-orange-50/70 text-center"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-emerald-700 shadow-sm"><ChartNoAxesCombined size={20} /></span><p className="mt-3 text-sm font-semibold text-zinc-700">Belum ada transaksi pada rentang ini</p><p className="mt-1 text-xs text-zinc-500">Arus kas akan terlihat setelah transaksi dicatat.</p></div> : <div className="h-64 w-full sm:h-72">
      <ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="#e8eeeb" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="date" tickFormatter={label} tickLine={false} axisLine={false} interval={range === "6m" ? 0 : "preserveStartEnd"} minTickGap={range === "6m" ? 0 : 26} tick={{ fontSize: range === "6m" ? 10 : 11, fill: "#71717a" }} />
        <YAxis tickFormatter={(value: number) => value === 0 ? "0" : value >= 1_000_000 ? `${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : value >= 1_000 ? `${(value / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb` : value.toLocaleString("id-ID")} tickLine={false} axisLine={false} width={48} tick={{ fontSize: 11, fill: "#71717a" }} />
        <Tooltip labelFormatter={label} formatter={(value, name) => [formatIDR(Number(value)), String(name)]} contentStyle={{ border: "1px solid #dcebe4", borderRadius: 12, boxShadow: "0 12px 32px rgba(24,24,27,.12)" }} />
        <Line type="monotone" dataKey="income" name="Pemasukan" stroke="#0f9f76" strokeWidth={3} dot={range === "6m" ? { r: 3, fill: "#0f9f76", strokeWidth: 0 } : false} activeDot={{ r: 5, fill: "#0f9f76", stroke: "white", strokeWidth: 2 }} />
        <Line type="monotone" dataKey="expense" name="Pengeluaran" stroke="#f97316" strokeWidth={3} dot={range === "6m" ? { r: 3, fill: "#f97316", strokeWidth: 0 } : false} activeDot={{ r: 5, fill: "#f97316", stroke: "white", strokeWidth: 2 }} />
      </LineChart></ResponsiveContainer>
    </div>}
    <div className="mt-3 flex flex-wrap gap-2 text-xs"><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 font-medium text-emerald-800"><i className="h-2 w-2 rounded-full bg-emerald-600" />Pemasukan</span><span className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 font-medium text-orange-800"><i className="h-2 w-2 rounded-full bg-orange-500" />Pengeluaran</span></div>
  </div>;
}

function dateKeyInJakarta(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Jakarta",
  }).formatToParts(date);
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? "00";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

function weekStartKey(dayKey: string) {
  const date = new Date(`${dayKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

"use client";

import { useMemo, useState } from "react";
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
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-base font-semibold text-zinc-900">Arus kas</h2><p className="mt-1 text-sm text-zinc-500">{range === "30d" ? "Total per minggu · 30 hari terakhir" : "Total per bulan · 6 bulan terakhir"}</p></div>
      <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-1" aria-label="Rentang grafik">
        {([ ["30d", "30 hari"], ["6m", "6 bulan"] ] as const).map(([value, title]) => <button key={value} type="button" onClick={() => setRange(value)} aria-pressed={range === value} className={`rounded-md px-3 py-1.5 text-xs font-medium ${range === value ? "bg-white text-emerald-800 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}>{title}</button>)}
      </div>
    </div>
    {!chartData.some(point => point.income > 0 || point.expense > 0) ? <div className="flex h-64 items-center justify-center text-sm text-zinc-500">Belum ada transaksi pada rentang ini.</div> : <div className="h-64 w-full sm:h-72">
      <ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="#eef1ef" vertical={false} />
        <XAxis dataKey="date" tickFormatter={label} tickLine={false} axisLine={false} interval={range === "6m" ? 0 : "preserveStartEnd"} minTickGap={range === "6m" ? 0 : 26} tick={{ fontSize: range === "6m" ? 10 : 11, fill: "#71717a" }} />
        <YAxis tickFormatter={(value: number) => value === 0 ? "0" : value >= 1_000_000 ? `${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : value >= 1_000 ? `${(value / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb` : value.toLocaleString("id-ID")} tickLine={false} axisLine={false} width={48} tick={{ fontSize: 11, fill: "#71717a" }} />
        <Tooltip labelFormatter={label} formatter={(value, name) => [formatIDR(Number(value)), String(name)]} contentStyle={{ border: "1px solid #e4e4e7", borderRadius: 10 }} />
        <Line type="monotone" dataKey="income" name="Pemasukan" stroke="#16845b" strokeWidth={2.5} dot={range === "6m" ? { r: 3, fill: "#16845b" } : false} activeDot={{ r: 5 }} />
        <Line type="monotone" dataKey="expense" name="Pengeluaran" stroke="#d35d55" strokeWidth={2.5} dot={range === "6m" ? { r: 3, fill: "#d35d55" } : false} activeDot={{ r: 5 }} />
      </LineChart></ResponsiveContainer>
    </div>}
    <div className="mt-2 flex gap-5 text-xs text-zinc-600"><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-emerald-700" />Pemasukan</span><span className="inline-flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-rose-600" />Pengeluaran</span></div>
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

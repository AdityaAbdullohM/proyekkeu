"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Layers3 } from "lucide-react";
import { formatIDR } from "@/lib/format";

const colors = [
  "#0f9f76",
  "#f97316",
  "#6366f1",
  "#ec4899",
  "#06b6d4",
  "#eab308",
  "#8b5cf6",
  "#f43f5e",
];

export type ExpenseCategoryTotal = {
  category: string;
  amount: number;
};

export function ExpenseChart({ data }: { data: ExpenseCategoryTotal[] }) {
  if (!data.length) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-pink-50/70 via-white to-violet-50/70 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-violet-600 shadow-sm"><Layers3 size={20} /></span>
        <p className="mt-3 text-sm font-semibold text-zinc-700">Belum ada pengeluaran bulan ini</p>
        <p className="mt-1 text-xs text-zinc-500">Kategori akan muncul setelah ada transaksi.</p>
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-6">
      <div className="relative h-60">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="category"
              innerRadius={66}
              outerRadius={88}
              paddingAngle={2}
              stroke="white"
              strokeWidth={2}
            >
              {data.map((item, index) => (
                <Cell fill={colors[index % colors.length]} key={item.category} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatIDR(Number(value))}
              contentStyle={{
                border: "1px solid #e4e4e7",
                borderRadius: 12,
                boxShadow: "0 12px 32px rgba(24,24,27,.12)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-zinc-500">Total</span>
          <span className="mt-1 max-w-[130px] truncate text-sm font-semibold tabular-nums text-zinc-900">
            {formatIDR(total)}
          </span>
        </div>
      </div>
      <ul className="space-y-3.5">
        {data.map((item, index) => (
          <li className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3 transition hover:bg-white hover:shadow-sm" key={item.category}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-sm text-zinc-600">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: colors[index % colors.length] }}
                />
                <span className="truncate">{item.category}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-medium tabular-nums text-zinc-900">
                  {formatIDR(item.amount)}
                </span>
                <span className="block text-[11px] tabular-nums text-zinc-400">
                  {((item.amount / total) * 100).toFixed(0)}%
                </span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full rounded-full"
                style={{
                  backgroundColor: colors[index % colors.length],
                  width: `${(item.amount / total) * 100}%`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

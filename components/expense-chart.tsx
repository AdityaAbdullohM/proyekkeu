"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatIDR } from "@/lib/format";

const colors = [
  "#dc5a4f",
  "#e87845",
  "#c94b68",
  "#d99035",
  "#a65b50",
  "#e16c5b",
  "#be7047",
  "#cf8754",
];

export type ExpenseCategoryTotal = {
  category: string;
  amount: number;
};

export function ExpenseChart({ data }: { data: ExpenseCategoryTotal[] }) {
  if (!data.length) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-zinc-500">
        Belum ada pengeluaran bulan ini.
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative h-56">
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
                borderRadius: 8,
                boxShadow: "0 2px 6px rgba(24,24,27,.05)",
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
          <li className="space-y-1.5" key={item.category}>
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

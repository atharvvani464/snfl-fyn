import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { money } from "@/lib/format";

type ChartPoint = { month: string; inflow: number; outflow: number; net_flow: number };

export function CashflowChart({ chartData }: { chartData: ChartPoint[] }) {
  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Cash flow radar</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-white">Monthly inflow vs outflow</h2>
        </div>
        <div className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.28em] text-slate-300">
          {chartData.length} monthly points
        </div>
      </div>

      <div className="mt-6 h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="4 4" stroke="rgba(148, 163, 184, 0.12)" />
            <XAxis dataKey="month" stroke="#94a3b8" tickLine={false} axisLine={false} />
            <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} tickFormatter={(value) => `$${Number(value) / 1000}k`} />
            <Tooltip
              cursor={{ fill: "rgba(56, 189, 248, 0.08)" }}
              contentStyle={{ backgroundColor: "#08111f", borderColor: "rgba(148, 163, 184, 0.18)", borderRadius: 16, color: "#f8fafc" }}
              formatter={(value: number, name: string) => [money(value), name]}
            />
            <Legend />
            <Bar dataKey="inflow" name="Inflow" radius={[10, 10, 0, 0]} fill="#38bdf8" />
            <Bar dataKey="outflow" name="Outflow" radius={[10, 10, 0, 0]} fill="#f97316" />
            <Bar dataKey="net_flow" name="Net flow" radius={[10, 10, 0, 0]} fill="#14b8a6" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}

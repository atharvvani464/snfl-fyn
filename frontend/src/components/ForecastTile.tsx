"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { fetchForecast } from "@/lib/api";
import { money, monthLabel } from "@/lib/format";
import type { ForecastResponse } from "@/lib/types";

const TREND_TONE: Record<string, string> = {
  increasing: "text-rose-300",
  decreasing: "text-emerald-300",
  flat: "text-slate-300",
};

const TREND_ARROW: Record<string, string> = {
  increasing: "↑",
  decreasing: "↓",
  flat: "→",
};

export function ForecastTile() {
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchForecast()
      .then((result) => {
        if (!cancelled) setForecast(result);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const chartData = forecast
    ? [
        ...forecast.basis.map((point) => ({ month: monthLabel(point.month_start), outflow: point.outflow, forecast: null as number | null })),
        { month: monthLabel(forecast.predicted_month_label), outflow: null as number | null, forecast: forecast.predicted_next_month_burn },
      ]
    : [];

  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Forward-looking</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-white">Next-month burn forecast</h2>
        </div>
        {forecast && (
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-slate-300">
            {forecast.engine === "snowpark-ml" ? "Snowpark ML" : "Local OLS"} · {forecast.data_mode}
          </span>
        )}
      </div>

      {error && <div className="mt-6 text-sm text-slate-400">Forecast unavailable — couldn&apos;t reach the backend.</div>}

      {forecast && (
        <>
          <div className="mt-6 flex flex-wrap items-end gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Predicted burn · {forecast.predicted_month_label}</p>
              <p className="font-display mt-2 text-3xl font-semibold text-white">{money(forecast.predicted_next_month_burn)}</p>
            </div>
            <div className={`flex items-center gap-1 text-sm font-semibold ${TREND_TONE[forecast.trend_direction] ?? "text-slate-300"}`}>
              <span>{TREND_ARROW[forecast.trend_direction] ?? "→"}</span>
              <span className="capitalize">{forecast.trend_direction}</span>
            </div>
            <div className="text-xs uppercase tracking-[0.25em] text-slate-400">
              {forecast.trend_confidence} confidence · {forecast.historical_points_used} months of history
            </div>
          </div>

          <div className="mt-6 h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(148, 163, 184, 0.12)" />
                <XAxis dataKey="month" stroke="#94a3b8" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} tickFormatter={(value) => `$${Number(value) / 1000}k`} fontSize={11} />
                <Tooltip
                  cursor={{ fill: "rgba(56, 189, 248, 0.08)" }}
                  contentStyle={{ backgroundColor: "#08111f", borderColor: "rgba(148, 163, 184, 0.18)", borderRadius: 16, color: "#f8fafc" }}
                  formatter={(value: number, name: string) => [money(value), name === "outflow" ? "Actual burn" : "Forecast burn"]}
                />
                <Bar dataKey="outflow" name="outflow" radius={[8, 8, 0, 0]} fill="#f97316" />
                <Bar dataKey="forecast" name="forecast" radius={[8, 8, 0, 0]} fill="#64748b" fillOpacity={0.5} stroke="#94a3b8" strokeDasharray="4 4" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </article>
  );
}

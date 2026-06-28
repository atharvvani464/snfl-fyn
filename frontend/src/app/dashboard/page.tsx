"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type FinanceOverview = {
  snapshot_date: string;
  summary: {
    assets: number;
    income: number;
    spend: number;
    net_flow: number;
    savings_rate: number;
  };
  accounts: Array<{ account: string; balance: number }>;
  transactions: Array<{ date: string; description: string; category: string; amount: number }>;
  category_breakdown: Array<{ category: string; spent: number; income: number; budget: number | null; variance: number | null }>;
  alerts: string[];
};

type AggregateRow = {
  budget_month: string;
  clean_category: string;
  total_spent: number;
  transaction_count: number;
  total_income: number;
  total_expenses: number;
};

type ChartPoint = {
  month: string;
  income: number;
  spend: number;
  net_flow: number;
};

const demoFallback: FinanceOverview = {
  snapshot_date: "2026-06-27",
  summary: { assets: 0, income: 0, spend: 0, net_flow: 0, savings_rate: 0 },
  accounts: [],
  transactions: [],
  category_breakdown: [],
  alerts: [],
};

const fallbackMetrics: AggregateRow[] = [
  { budget_month: "2026-05", clean_category: "Salary", total_spent: 18450, transaction_count: 1, total_income: 18450, total_expenses: 0 },
  { budget_month: "2026-05", clean_category: "Housing", total_spent: 4200, transaction_count: 2, total_income: 0, total_expenses: 4200 },
  { budget_month: "2026-06", clean_category: "Salary", total_spent: 35500, transaction_count: 3, total_income: 35500, total_expenses: 0 },
  { budget_month: "2026-06", clean_category: "Housing", total_spent: 4200, transaction_count: 2, total_income: 0, total_expenses: 4200 },
  { budget_month: "2026-06", clean_category: "Travel", total_spent: 1600, transaction_count: 1, total_income: 0, total_expenses: 1600 },
];

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function percent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

async function loadOverview(): Promise<FinanceOverview> {
  try {
    const response = await fetch("/api/v1/finance/overview", { cache: "no-store" });
    if (!response.ok) {
      return demoFallback;
    }
    return (await response.json()) as FinanceOverview;
  } catch {
    return demoFallback;
  }
}

async function loadMetrics(): Promise<AggregateRow[]> {
  try {
    const response = await fetch("/api/v1/analytics/metrics/summary", { cache: "no-store" });
    if (!response.ok) {
      return fallbackMetrics;
    }
    const rows = (await response.json()) as AggregateRow[];
    return rows.length ? rows : fallbackMetrics;
  } catch {
    return fallbackMetrics;
  }
}

function buildChartSeries(rows: AggregateRow[]): ChartPoint[] {
  const monthly = new Map<string, ChartPoint>();

  for (const row of rows) {
    const current = monthly.get(row.budget_month) ?? {
      month: row.budget_month,
      income: 0,
      spend: 0,
      net_flow: 0,
    };

    current.income += row.total_income;
    current.spend += row.total_expenses || row.total_spent;
    current.net_flow = current.income - current.spend;
    monthly.set(row.budget_month, current);
  }

  return [...monthly.values()].sort((left, right) => left.month.localeCompare(right.month));
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<FinanceOverview>(demoFallback);
  const [metrics, setMetrics] = useState<AggregateRow[]>(fallbackMetrics);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [overviewResult, metricsResult] = await Promise.all([loadOverview(), loadMetrics()]);
      if (!cancelled) {
        setOverview(overviewResult);
        setMetrics(metricsResult);
        setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const chartData = useMemo(() => buildChartSeries(metrics), [metrics]);
  const topCategories = useMemo(() => [...overview.category_breakdown].sort((left, right) => right.spent - left.spent).slice(0, 5), [overview.category_breakdown]);
  const latestMonth = chartData[chartData.length - 1];

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center px-6 text-slate-300">Synchronizing Financial Data Storage...</main>;
  }

  return (
    <main className="relative min-h-screen overflow-hidden px-6 py-10 md:px-8 lg:px-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),_transparent_26%),radial-gradient(circle_at_top_right,_rgba(14,165,233,0.12),_transparent_22%),linear-gradient(180deg,rgba(5,8,22,0.94),rgba(9,15,31,0.98))]" />

      <div className="relative mx-auto flex max-w-7xl flex-col gap-8 text-slate-100">
        <section className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <div className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-8 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.35em] text-cyan-200/70">
              <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-cyan-100">FinLake AI</span>
              <span>Command Core</span>
              <span>{metrics.length ? "Live Snowflake stream" : "Demo fallback"}</span>
            </div>
            <h1 className="font-display mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-6xl">Financial command center for Snowflake-led telemetry.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 md:text-base">
              The dashboard now pulls from the spec-aligned analytics summary route and renders the monthly run-rate chart directly inside the Next.js shell.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-300">
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">Latest month</div>
                <div className="mt-2 text-lg font-semibold text-white">{latestMonth?.month ?? overview.snapshot_date.slice(0, 7)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">Net flow</div>
                <div className={`mt-2 text-lg font-semibold ${overview.summary.net_flow >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{money(overview.summary.net_flow)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">Savings rate</div>
                <div className="mt-2 text-lg font-semibold text-sky-200">{percent(overview.summary.savings_rate)}</div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            {[
              { label: "Assets", value: money(overview.summary.assets), accent: "text-cyan-200" },
              { label: "Income", value: money(overview.summary.income), accent: "text-emerald-300" },
              { label: "Spend", value: money(overview.summary.spend), accent: "text-rose-300" },
              { label: "Transactions", value: String(overview.transactions.length), accent: "text-violet-200" },
            ].map((metric) => (
              <article key={metric.label} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5 shadow-lg shadow-slate-950/10 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{metric.label}</p>
                <p className={`font-display mt-3 text-3xl font-semibold ${metric.accent}`}>{metric.value}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Monthly run-rate</p>
                <h2 className="font-display mt-2 text-2xl font-semibold text-white">Income versus spend</h2>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.28em] text-slate-300">
                {metrics.length} aggregate rows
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
                  <Bar dataKey="income" name="Income" radius={[10, 10, 0, 0]} fill="#38bdf8" />
                  <Bar dataKey="spend" name="Spend" radius={[10, 10, 0, 0]} fill="#f97316" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Top categories</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Budget pressure by category</h2>
            <div className="mt-6 space-y-4">
              {topCategories.map((entry, index) => {
                const maxValue = Math.max(...topCategories.map((item) => item.spent), 1);
                const width = Math.max(10, (entry.spent / maxValue) * 100);
                const palette = ["#38bdf8", "#14b8a6", "#a78bfa", "#f97316", "#f43f5e"];

                return (
                  <div key={entry.category} className="space-y-2 rounded-2xl border border-white/10 bg-black/15 p-4">
                    <div className="flex items-center justify-between gap-4 text-sm text-slate-300">
                      <span className="font-medium text-white">{entry.category}</span>
                      <span>{money(entry.spent)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div className="h-2 rounded-full" style={{ width: `${width}%`, backgroundColor: palette[index % palette.length] }} />
                    </div>
                    <div className="flex items-center justify-between text-xs uppercase tracking-[0.25em] text-slate-400">
                      <span>{entry.budget ? `Budget ${money(entry.budget)}` : `${entry.variance ?? 0} variance`}</span>
                      <span className={entry.income ? "text-emerald-300" : "text-slate-400"}>{money(entry.income)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Signals</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Alerts to review</h2>
            <div className="mt-6 space-y-3">
              {overview.alerts.length ? (
                overview.alerts.map((alert) => (
                  <div key={alert} className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-4 text-sm text-slate-200">
                    {alert}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No alerts loaded.</p>
              )}
            </div>
          </article>

          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Transactions</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Recent ledger activity</h2>
            <div className="mt-6 space-y-3">
              {overview.transactions.slice(0, 5).map((transaction) => (
                <div key={`${transaction.date}-${transaction.description}`} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/10 p-4">
                  <div>
                    <p className="text-sm text-white">{transaction.description}</p>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                      {transaction.category} · {transaction.date}
                    </p>
                  </div>
                  <p className={`text-sm font-semibold ${transaction.amount >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{money(transaction.amount)}</p>
                </div>
              ))}
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}

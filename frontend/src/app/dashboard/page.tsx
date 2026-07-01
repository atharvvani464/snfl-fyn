"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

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

type CashflowPoint = {
  month_start: string;
  inflow: number;
  outflow: number;
  net_flow: number;
};

type CategoryInsight = {
  category: string;
  spent: number;
  income: number;
  budget: number | null;
  variance: number | null;
};

type ExecutiveItem = {
  title: string;
  detail: string;
  impact: string;
};

type ExecutiveSummary = {
  snapshot_date: string;
  data_mode: string;
  health_status: string;
  health_score: number;
  headline: string;
  subheadline: string;
  assets: number;
  income: number;
  spend: number;
  net_flow: number;
  savings_rate: number;
  monthly_cashflow: CashflowPoint[];
  top_categories: CategoryInsight[];
  priorities: ExecutiveItem[];
  risks: ExecutiveItem[];
  opportunities: ExecutiveItem[];
  board_notes: string[];
  stream_status: string;
};

const syntheticOverview: FinanceOverview = {
  snapshot_date: "2026-06-27",
  summary: { assets: 0, income: 0, spend: 0, net_flow: 0, savings_rate: 0 },
  accounts: [],
  transactions: [],
  category_breakdown: [],
  alerts: [],
};

const syntheticExecutive: ExecutiveSummary = {
  snapshot_date: "2026-06-27",
  data_mode: "synthetic",
  health_status: "Watch",
  health_score: 0,
  headline: "Synthetic executive stream starting up.",
  subheadline: "Waiting for the backend executive summary.",
  assets: 0,
  income: 0,
  spend: 0,
  net_flow: 0,
  savings_rate: 0,
  monthly_cashflow: [],
  top_categories: [],
  priorities: [],
  risks: [],
  opportunities: [],
  board_notes: [],
  stream_status: "synthetic-stream",
};

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function percent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

async function loadOverview(apiBaseUrl: string): Promise<FinanceOverview> {
  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/finance/overview`, { cache: "no-store" });
    if (!response.ok) {
      return syntheticOverview;
    }
    return (await response.json()) as FinanceOverview;
  } catch {
    return syntheticOverview;
  }
}

async function loadExecutiveSummary(apiBaseUrl: string): Promise<ExecutiveSummary> {
  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/analytics/executive-summary`, { cache: "no-store" });
    if (!response.ok) {
      return syntheticExecutive;
    }
    return (await response.json()) as ExecutiveSummary;
  } catch {
    return syntheticExecutive;
  }
}

function scoreTone(score: number) {
  if (score >= 80) return "text-emerald-300";
  if (score >= 60) return "text-cyan-300";
  return "text-amber-300";
}

function scoreRing(score: number) {
  const clamped = Math.max(0, Math.min(score, 100));
  return {
    background: `conic-gradient(#22d3ee ${clamped}%, rgba(255,255,255,0.08) ${clamped}% 100%)`,
  };
}

function monthLabel(value: string) {
  return value.slice(0, 7);
}

export default function DashboardPage() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
  const [overview, setOverview] = useState<FinanceOverview>(syntheticOverview);
  const [executive, setExecutive] = useState<ExecutiveSummary>(syntheticExecutive);
  const [streamConnected, setStreamConnected] = useState(false);
  const [pulseFeed, setPulseFeed] = useState<Array<{ id: number; text: string }>>([]);
  const [loading, setLoading] = useState(true);
  const pulseId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const source = new EventSource(`${apiBaseUrl}/api/v1/analytics/stream`);

    source.addEventListener("executive-summary", (event) => {
      const message = event as MessageEvent<string>;
      try {
        const payload = JSON.parse(message.data) as ExecutiveSummary;
        setExecutive(payload);
        setStreamConnected(true);
        const text = `${payload.snapshot_date} · ${payload.health_status} · ${payload.stream_status}`;
        setPulseFeed((current) => [{ id: pulseId.current += 1, text }, ...current].slice(0, 5));
      } catch {
        setStreamConnected(false);
      }
    });

    source.onerror = () => {
      setStreamConnected(false);
    };

    async function load() {
      const [overviewResult, executiveResult] = await Promise.all([
        loadOverview(apiBaseUrl),
        loadExecutiveSummary(apiBaseUrl),
      ]);
      if (!cancelled) {
        setOverview(overviewResult);
        setExecutive(executiveResult);
        setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
      source.close();
    };
  }, []);

  const chartData = useMemo(
    () =>
      executive.monthly_cashflow.map((entry) => ({
        month: monthLabel(entry.month_start),
        inflow: entry.inflow,
        outflow: entry.outflow,
        net_flow: entry.net_flow,
      })),
    [executive.monthly_cashflow],
  );

  const accountRows = useMemo(() => [...overview.accounts].sort((left, right) => right.balance - left.balance), [overview.accounts]);
  const categoryRows = useMemo(() => [...executive.top_categories].sort((left, right) => right.spent - left.spent), [executive.top_categories]);
  const transactionRows = useMemo(() => overview.transactions.slice(0, 6), [overview.transactions]);

  const healthArcStyle = scoreRing(executive.health_score);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-slate-300">
        <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-5 py-3 text-sm tracking-[0.28em] uppercase text-cyan-100 shadow-lg shadow-cyan-950/20">
          Synchronizing executive telemetry...
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden px-6 py-10 md:px-8 lg:px-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),_transparent_26%),radial-gradient(circle_at_top_right,_rgba(14,165,233,0.12),_transparent_22%),linear-gradient(180deg,rgba(5,8,22,0.94),rgba(9,15,31,0.98))]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />

      <div className="relative mx-auto flex max-w-7xl flex-col gap-8 text-slate-100">
        <section className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <div className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-8 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.35em] text-cyan-200/70">
              <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-cyan-100">FinLake AI</span>
              <span>Executive Control Room</span>
              <span>{executive.data_mode === "live" ? "Live Snowflake stream" : "Synthetic leadership stream"}</span>
              <span className={streamConnected ? "text-emerald-300" : "text-amber-300"}>{streamConnected ? "stream connected" : "stream reconnecting"}</span>
            </div>
            <h1 className="font-display mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-6xl">{executive.headline}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300 md:text-base">{executive.subheadline}</p>

            <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-300">
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">Snapshot</div>
                <div className="mt-2 text-lg font-semibold text-white">{executive.snapshot_date}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">Net flow</div>
                <div className={`mt-2 text-lg font-semibold ${executive.net_flow >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{money(executive.net_flow)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">Savings rate</div>
                <div className="mt-2 text-lg font-semibold text-sky-200">{percent(executive.savings_rate)}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">Health</div>
                <div className={`mt-2 text-lg font-semibold ${scoreTone(executive.health_score)}`}>{executive.health_status}</div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            {[
              { label: "Assets", value: money(executive.assets), accent: "text-cyan-200" },
              { label: "Income", value: money(executive.income), accent: "text-emerald-300" },
              { label: "Spend", value: money(executive.spend), accent: "text-rose-300" },
              { label: "Health score", value: `${executive.health_score}/100`, accent: scoreTone(executive.health_score) },
            ].map((metric) => (
              <article key={metric.label} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5 shadow-lg shadow-slate-950/10 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{metric.label}</p>
                <p className={`font-display mt-3 text-3xl font-semibold ${metric.accent}`}>{metric.value}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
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

          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Board packet</p>
                <h2 className="font-display mt-2 text-2xl font-semibold text-white">What leadership should know</h2>
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/10">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-cyan-300/30" style={healthArcStyle}>
                  <span className="text-sm font-semibold text-white">{executive.health_score}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {executive.board_notes.map((note) => (
                <div key={note} className="rounded-2xl border border-white/10 bg-black/15 p-4 text-sm text-slate-200">
                  {note}
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Live stream</p>
              <div className="mt-3 space-y-2 text-sm text-slate-200">
                {pulseFeed.length ? pulseFeed.map((pulse) => <div key={pulse.id}>{pulse.text}</div>) : <div>Listening for Snowflake or synthetic stream pulses.</div>}
              </div>
            </div>
          </article>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr_1fr]">
          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Priority actions</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Do this next</h2>
            <div className="mt-6 space-y-3">
              {executive.priorities.map((item) => (
                <div key={item.title} className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-4">
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="mt-1 text-sm text-slate-300">{item.detail}</div>
                  <div className="mt-2 text-xs uppercase tracking-[0.25em] text-cyan-200/70">{item.impact}</div>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Risk lens</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Risks and opportunities</h2>
            <div className="mt-6 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-rose-200/70">Risks</p>
                <div className="mt-3 space-y-3">
                  {executive.risks.length ? executive.risks.map((item) => (
                    <div key={item.title} className="rounded-2xl border border-rose-300/10 bg-rose-300/5 p-4">
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <div className="mt-1 text-sm text-slate-300">{item.detail}</div>
                    </div>
                  )) : <div className="text-sm text-slate-400">No material risks surfaced.</div>}
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-emerald-200/70">Opportunities</p>
                <div className="mt-3 space-y-3">
                  {executive.opportunities.length ? executive.opportunities.map((item) => (
                    <div key={item.title} className="rounded-2xl border border-emerald-300/10 bg-emerald-300/5 p-4">
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <div className="mt-1 text-sm text-slate-300">{item.detail}</div>
                    </div>
                  )) : <div className="text-sm text-slate-400">No immediate opportunities identified.</div>}
                </div>
              </div>
            </div>
          </article>

          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Top categories</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Budget pressure</h2>
            <div className="mt-6 space-y-4">
              {categoryRows.map((entry, index) => {
                const maxValue = Math.max(...categoryRows.map((item) => item.spent), 1);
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
                      <span>{entry.budget ? `Budget ${money(entry.budget)}` : "No budget defined"}</span>
                      <span className={entry.variance && entry.variance >= 0 ? "text-emerald-300" : "text-slate-400"}>
                        {entry.variance !== null ? `Variance ${money(entry.variance)}` : "Variance n/a"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Accounts</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Liquidity snapshot</h2>
            <div className="mt-6 space-y-3">
              {accountRows.length ? accountRows.map((account) => (
                <div key={account.account} className="rounded-2xl border border-white/10 bg-black/15 p-4">
                  <div className="text-sm text-slate-400">{account.account}</div>
                  <div className="mt-1 text-lg font-semibold text-white">{money(account.balance)}</div>
                </div>
              )) : <div className="text-sm text-slate-400">No account data loaded yet.</div>}
            </div>
          </article>

          <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Transactions</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-white">Recent ledger activity</h2>
            <div className="mt-6 space-y-3">
              {transactionRows.length ? transactionRows.map((transaction) => (
                <div key={`${transaction.date}-${transaction.description}`} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/10 p-4">
                  <div>
                    <p className="text-sm text-white">{transaction.description}</p>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                      {transaction.category} · {transaction.date}
                    </p>
                  </div>
                  <p className={`text-sm font-semibold ${transaction.amount >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{money(transaction.amount)}</p>
                </div>
              )) : <div className="text-sm text-slate-400">No transactions loaded.</div>}
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}

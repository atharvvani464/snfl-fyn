"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { AccountsList } from "@/components/AccountsList";
import { AskFinLakePanel } from "@/components/AskFinLakePanel";
import { BoardPacket } from "@/components/BoardPacket";
import { BudgetPressure } from "@/components/BudgetPressure";
import { CashflowChart } from "@/components/CashflowChart";
import { ForecastTile } from "@/components/ForecastTile";
import { HeroHeader } from "@/components/HeroHeader";
import { KpiTiles } from "@/components/KpiTiles";
import { PriorityPanel } from "@/components/PriorityPanel";
import { RiskOpportunityPanel } from "@/components/RiskOpportunityPanel";
import { TransactionsList } from "@/components/TransactionsList";
import { API_BASE_URL, loadExecutiveSummary, loadOverview } from "@/lib/api";
import { monthLabel } from "@/lib/format";
import { syntheticExecutive, syntheticOverview } from "@/lib/types";
import type { ExecutiveSummary, FinanceOverview } from "@/lib/types";

export default function DashboardPage() {
  const [overview, setOverview] = useState<FinanceOverview>(syntheticOverview);
  const [executive, setExecutive] = useState<ExecutiveSummary>(syntheticExecutive);
  const [streamConnected, setStreamConnected] = useState(false);
  const [pulseFeed, setPulseFeed] = useState<Array<{ id: number; text: string }>>([]);
  const [loading, setLoading] = useState(true);
  const pulseId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const source = new EventSource(`${API_BASE_URL}/api/v1/analytics/stream`);

    source.addEventListener("executive-summary", (event) => {
      const message = event as MessageEvent<string>;
      try {
        const payload = JSON.parse(message.data) as ExecutiveSummary;
        setExecutive(payload);
        setStreamConnected(true);
        const text = `${payload.snapshot_date} · ${payload.health_status} · ${payload.stream_status}`;
        setPulseFeed((current) => [{ id: (pulseId.current += 1), text }, ...current].slice(0, 5));
      } catch {
        setStreamConnected(false);
      }
    });

    source.onerror = () => {
      setStreamConnected(false);
    };

    async function load() {
      const [overviewResult, executiveResult] = await Promise.all([loadOverview(), loadExecutiveSummary()]);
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
          <HeroHeader executive={executive} streamConnected={streamConnected} />
          <KpiTiles executive={executive} />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <CashflowChart chartData={chartData} />
          <BoardPacket executive={executive} pulseFeed={pulseFeed} />
        </section>

        <section className="grid gap-6">
          <ForecastTile />
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr_1fr]">
          <PriorityPanel priorities={executive.priorities} />
          <RiskOpportunityPanel risks={executive.risks} opportunities={executive.opportunities} />
          <BudgetPressure categoryRows={categoryRows} />
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <AccountsList accounts={accountRows} />
          <TransactionsList transactions={transactionRows} />
        </section>

        <section className="grid gap-6">
          <AskFinLakePanel />
        </section>
      </div>
    </main>
  );
}

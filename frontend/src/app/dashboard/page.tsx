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

const demoFallback: FinanceOverview = {
  snapshot_date: "2026-06-27",
  summary: { assets: 0, income: 0, spend: 0, net_flow: 0, savings_rate: 0 },
  accounts: [],
  transactions: [],
  category_breakdown: [],
  alerts: [],
};

async function loadOverview(): Promise<FinanceOverview> {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

  try {
    const response = await fetch(`${baseUrl}/api/v1/finance/overview`, { cache: "no-store" });
    if (!response.ok) {
      return demoFallback;
    }
    return (await response.json()) as FinanceOverview;
  } catch {
    return demoFallback;
  }
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function percent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export default async function DashboardPage() {
  const data = await loadOverview();
  const topCategories = [...data.category_breakdown].sort((left, right) => right.spent - left.spent).slice(0, 5);
  const transactionSample = data.transactions.slice(0, 5);
  const maxCategoryValue = Math.max(1, ...topCategories.map((entry) => Math.max(entry.spent, entry.income)));

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-6 py-12">
      <section className="max-w-3xl space-y-4">
        <p className="text-sm uppercase tracking-[0.35em] text-cyan-200/70">FinLake AI</p>
        <h1 className="text-4xl font-semibold tracking-tight text-white md:text-6xl">Command center for snowflake finance telemetry.</h1>
        <p className="max-w-2xl text-base text-slate-300 md:text-lg">
          This dashboard shows account balances, cashflow, and budget pressure. Point the backend at Snowflake later and the same endpoints can swap from demo data to live warehouse metrics.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Assets", value: money(data.summary.assets) },
          { label: "Income", value: money(data.summary.income) },
          { label: "Spend", value: money(data.summary.spend) },
          { label: "Savings rate", value: percent(data.summary.savings_rate) },
        ].map((metric) => (
          <article key={metric.label} className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
            <p className="text-sm text-slate-400">{metric.label}</p>
            <p className="mt-3 text-2xl font-semibold text-white md:text-3xl">{metric.value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <article className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-200/60">Budget by category</p>
              <h2 className="mt-2 text-xl font-semibold text-white">Where cash is going</h2>
            </div>
            <p className="text-sm text-slate-400">{data.snapshot_date}</p>
          </div>

          <div className="mt-6 space-y-4">
            {topCategories.length ? (
              topCategories.map((category) => {
                const width = Math.max(8, (Math.max(category.spent, category.income) / maxCategoryValue) * 100);
                return (
                  <div key={category.category} className="space-y-2">
                    <div className="flex items-center justify-between text-sm text-slate-300">
                      <span className="capitalize">{category.category}</span>
                      <span>{money(category.spent || category.income)}</span>
                    </div>
                    <div className="h-3 rounded-full bg-white/10">
                      <div className="h-3 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-400">Run the backend to load live metrics.</p>
            )}
          </div>
        </article>

        <article className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-200/60">Accounts</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Liquidity snapshot</h2>
          <div className="mt-6 space-y-4">
            {data.accounts.length ? (
              data.accounts.map((account) => (
                <div key={account.account} className="rounded-2xl border border-white/10 bg-black/10 p-4">
                  <p className="text-sm text-slate-400">{account.account}</p>
                  <p className="mt-1 text-xl font-semibold text-white">{money(account.balance)}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No accounts loaded yet.</p>
            )}
          </div>
        </article>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <article className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-200/60">Signals</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Alerts to review</h2>
          <div className="mt-6 space-y-3">
            {data.alerts.length ? (
              data.alerts.map((alert) => (
                <div key={alert} className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-4 text-sm text-slate-200">
                  {alert}
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No alerts loaded.</p>
            )}
          </div>
        </article>

        <article className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-200/60">Transactions</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Recent ledger activity</h2>
          <div className="mt-6 space-y-3">
            {transactionSample.length ? (
              transactionSample.map((transaction) => (
                <div key={`${transaction.date}-${transaction.description}`} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/10 p-4">
                  <div>
                    <p className="text-sm text-white">{transaction.description}</p>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                      {transaction.category} · {transaction.date}
                    </p>
                  </div>
                  <p className={`text-sm font-semibold ${transaction.amount >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                    {money(transaction.amount)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No transactions loaded.</p>
            )}
          </div>
        </article>
      </section>
    </main>
  );
}

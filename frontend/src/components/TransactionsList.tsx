import { money } from "@/lib/format";

type Transaction = { date: string; description: string; category: string; amount: number };

export function TransactionsList({ transactions }: { transactions: Transaction[] }) {
  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Transactions</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-white">Recent ledger activity</h2>
      <div className="mt-6 space-y-3">
        {transactions.length ? (
          transactions.map((transaction) => (
            <div key={`${transaction.date}-${transaction.description}`} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/10 p-4">
              <div>
                <p className="text-sm text-white">{transaction.description}</p>
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                  {transaction.category} · {transaction.date}
                </p>
              </div>
              <p className={`text-sm font-semibold ${transaction.amount >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{money(transaction.amount)}</p>
            </div>
          ))
        ) : (
          <div className="text-sm text-slate-400">No transactions loaded.</div>
        )}
      </div>
    </article>
  );
}

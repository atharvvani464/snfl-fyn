import { money } from "@/lib/format";

export function AccountsList({ accounts }: { accounts: Array<{ account: string; balance: number }> }) {
  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Accounts</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-white">Liquidity snapshot</h2>
      <div className="mt-6 space-y-3">
        {accounts.length ? (
          accounts.map((account) => (
            <div key={account.account} className="rounded-2xl border border-white/10 bg-black/15 p-4">
              <div className="text-sm text-slate-400">{account.account}</div>
              <div className="mt-1 text-lg font-semibold text-white">{money(account.balance)}</div>
            </div>
          ))
        ) : (
          <div className="text-sm text-slate-400">No account data loaded yet.</div>
        )}
      </div>
    </article>
  );
}

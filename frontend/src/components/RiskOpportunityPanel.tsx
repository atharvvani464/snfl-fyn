import type { ExecutiveItem } from "@/lib/types";

export function RiskOpportunityPanel({ risks, opportunities }: { risks: ExecutiveItem[]; opportunities: ExecutiveItem[] }) {
  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Risk lens</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-white">Risks and opportunities</h2>
      <div className="mt-6 space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-rose-200/70">Risks</p>
          <div className="mt-3 space-y-3">
            {risks.length ? (
              risks.map((item) => (
                <div key={item.title} className="rounded-2xl border border-rose-300/10 bg-rose-300/5 p-4">
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="mt-1 text-sm text-slate-300">{item.detail}</div>
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-400">No material risks surfaced.</div>
            )}
          </div>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-emerald-200/70">Opportunities</p>
          <div className="mt-3 space-y-3">
            {opportunities.length ? (
              opportunities.map((item) => (
                <div key={item.title} className="rounded-2xl border border-emerald-300/10 bg-emerald-300/5 p-4">
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <div className="mt-1 text-sm text-slate-300">{item.detail}</div>
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-400">No immediate opportunities identified.</div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

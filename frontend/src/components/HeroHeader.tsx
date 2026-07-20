import { money, percent, scoreTone } from "@/lib/format";
import type { ExecutiveSummary } from "@/lib/types";

export function HeroHeader({ executive, streamConnected }: { executive: ExecutiveSummary; streamConnected: boolean }) {
  return (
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
  );
}

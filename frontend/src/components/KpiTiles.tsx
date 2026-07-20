import { money, scoreTone } from "@/lib/format";
import type { ExecutiveSummary } from "@/lib/types";

export function KpiTiles({ executive }: { executive: ExecutiveSummary }) {
  const metrics = [
    { label: "Assets", value: money(executive.assets), accent: "text-cyan-200" },
    { label: "Income", value: money(executive.income), accent: "text-emerald-300" },
    { label: "Spend", value: money(executive.spend), accent: "text-rose-300" },
    { label: "Health score", value: `${executive.health_score}/100`, accent: scoreTone(executive.health_score) },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
      {metrics.map((metric) => (
        <article key={metric.label} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5 shadow-lg shadow-slate-950/10 backdrop-blur">
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{metric.label}</p>
          <p className={`font-display mt-3 text-3xl font-semibold ${metric.accent}`}>{metric.value}</p>
        </article>
      ))}
    </div>
  );
}

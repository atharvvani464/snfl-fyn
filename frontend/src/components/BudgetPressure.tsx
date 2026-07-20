import { money } from "@/lib/format";
import type { CategoryInsight } from "@/lib/types";

const PALETTE = ["#38bdf8", "#14b8a6", "#a78bfa", "#f97316", "#f43f5e"];

export function BudgetPressure({ categoryRows }: { categoryRows: CategoryInsight[] }) {
  const maxValue = Math.max(...categoryRows.map((item) => item.spent), 1);

  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Top categories</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-white">Budget pressure</h2>
      <div className="mt-6 space-y-4">
        {categoryRows.map((entry, index) => {
          const width = Math.max(10, (entry.spent / maxValue) * 100);

          return (
            <div key={entry.category} className="space-y-2 rounded-2xl border border-white/10 bg-black/15 p-4">
              <div className="flex items-center justify-between gap-4 text-sm text-slate-300">
                <span className="font-medium text-white">{entry.category}</span>
                <span>{money(entry.spent)}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10">
                <div className="h-2 rounded-full" style={{ width: `${width}%`, backgroundColor: PALETTE[index % PALETTE.length] }} />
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
  );
}

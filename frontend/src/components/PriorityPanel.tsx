import type { ExecutiveItem } from "@/lib/types";

export function PriorityPanel({ priorities }: { priorities: ExecutiveItem[] }) {
  return (
    <article className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-2xl shadow-slate-950/20 backdrop-blur-xl">
      <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/60">Priority actions</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-white">Do this next</h2>
      <div className="mt-6 space-y-3">
        {priorities.map((item) => (
          <div key={item.title} className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-4">
            <div className="text-sm font-semibold text-white">{item.title}</div>
            <div className="mt-1 text-sm text-slate-300">{item.detail}</div>
            <div className="mt-2 text-xs uppercase tracking-[0.25em] text-cyan-200/70">{item.impact}</div>
          </div>
        ))}
      </div>
    </article>
  );
}

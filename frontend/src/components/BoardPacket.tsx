import { scoreRing } from "@/lib/format";
import type { ExecutiveSummary } from "@/lib/types";

export function BoardPacket({
  executive,
  pulseFeed,
}: {
  executive: ExecutiveSummary;
  pulseFeed: Array<{ id: number; text: string }>;
}) {
  const healthArcStyle = scoreRing(executive.health_score);

  return (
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
  );
}

export function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export function percent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export function monthLabel(value: string) {
  return value.slice(0, 7);
}

export function scoreTone(score: number) {
  if (score >= 80) return "text-emerald-300";
  if (score >= 60) return "text-cyan-300";
  return "text-amber-300";
}

export function scoreRing(score: number) {
  const clamped = Math.max(0, Math.min(score, 100));
  return {
    background: `conic-gradient(#22d3ee ${clamped}%, rgba(255,255,255,0.08) ${clamped}% 100%)`,
  };
}

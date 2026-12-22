/** Technique over time: share of clean reps per training day and the most common mistake. */
import type { FormExerciseId } from './exercises';

export interface TechniqueEntry {
  id: string;
  /** ISO timestamp */
  at: string;
  /** picked exercise (catalog / own / pattern id) */
  item: string;
  label: string;
  exercise: FormExerciseId;
  good: number;
  ok: number;
  bad: number;
  /** correction → number of reps */
  cues: Record<string, number>;
  /** hold exercises */
  holdMs?: number;
  /** speed loss at the end of the set (%) */
  lossPct?: number | null;
}

export interface TechniqueSummary {
  item: string;
  label: string;
  sets: number;
  reps: number;
  /** clean reps on the last day (%) */
  lastPct: number;
  /** average of up to three days before it (%) */
  prevPct: number | null;
  delta: number | null;
  lastAt: string;
  topCue: { cue: string; count: number; share: number } | null;
  /** one point per day: share of clean reps (%) */
  series: { x: string; y: number }[];
}

const graded = (e: Pick<TechniqueEntry, 'good' | 'ok' | 'bad'>) => e.good + e.ok + e.bad;
export const cleanPct = (e: Pick<TechniqueEntry, 'good' | 'ok' | 'bad'>): number | null => (graded(e) ? Math.round((e.good / graded(e)) * 100) : null);

/** local calendar day of a timestamp */
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function techniqueSummary(entries: TechniqueEntry[], item: string): TechniqueSummary | null {
  const mine = entries.filter((e) => e.item === item && graded(e) > 0).sort((a, b) => a.at.localeCompare(b.at));
  if (!mine.length) return null;
  const days = new Map<string, { good: number; ok: number; bad: number }>();
  for (const e of mine) {
    const d = days.get(dayOf(e.at)) ?? { good: 0, ok: 0, bad: 0 };
    days.set(dayOf(e.at), { good: d.good + e.good, ok: d.ok + e.ok, bad: d.bad + e.bad });
  }
  const series = [...days].map(([x, d]) => ({ x, y: cleanPct(d)! }));
  const lastPct = series[series.length - 1].y;
  const before = series.slice(-4, -1);
  const prevPct = before.length ? Math.round(before.reduce((s, p) => s + p.y, 0) / before.length) : null;

  // mistakes of the last five sets: older ones may be solved by now
  const recent = mine.slice(-5);
  const cues = new Map<string, number>();
  for (const e of recent) for (const [c, n] of Object.entries(e.cues)) cues.set(c, (cues.get(c) ?? 0) + n);
  const top = [...cues].sort((a, b) => b[1] - a[1])[0];
  const recentReps = recent.reduce((s, e) => s + graded(e), 0);

  return {
    item,
    label: mine[mine.length - 1].label,
    sets: mine.length,
    reps: mine.reduce((s, e) => s + graded(e), 0),
    lastPct,
    prevPct,
    delta: prevPct === null ? null : lastPct - prevPct,
    lastAt: mine[mine.length - 1].at,
    topCue: top ? { cue: top[0], count: top[1], share: Math.round((top[1] / recentReps) * 100) } : null,
    series,
  };
}

/** exercises with graded sets, last trained first */
export function techniqueOverview(entries: TechniqueEntry[]): TechniqueSummary[] {
  return [...new Set(entries.map((e) => e.item))]
    .map((i) => techniqueSummary(entries, i))
    .filter((s): s is TechniqueSummary => s !== null)
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

/**
 * Fatigue from bar/joint speed: the lifting phase gets slower rep by rep, the
 * speed loss against the best reps of the set gives a rough guess of how many
 * reps are left. It is an estimate, not a measurement.
 */
export interface FatigueEstimate {
  /** speed loss of the last reps against the best ones, 0 … 100 */
  lossPct: number;
  /** estimated reps left; 4 = four or more */
  rir: number;
}

/** reps needed before an estimate makes sense */
export const FATIGUE_MIN_REPS = 4;

export function estimateFatigue(speeds: (number | null | undefined)[]): FatigueEstimate | null {
  const v = speeds.filter((s): s is number => typeof s === 'number' && Number.isFinite(s) && s > 0);
  if (v.length < FATIGUE_MIN_REPS) return null;
  const sorted = [...v].sort((a, b) => b - a);
  // one single fast outlier is not a reference
  const best = sorted[0] > sorted[1] * 1.25 ? sorted[1] : (sorted[0] + sorted[1]) / 2;
  const a = v[v.length - 1];
  const b = v[v.length - 2];
  // both of the last two reps have to be slow, a single slow rep counts little
  const loss = Math.max(0, Math.min(1 - (a + b) / 2 / best, 1 - Math.max(a, b) / best + 0.1));
  const rir = loss < 0.2 ? 4 : loss < 0.33 ? 3 : loss < 0.43 ? 2 : loss < 0.53 ? 1 : 0;
  return { lossPct: Math.round(loss * 100), rir };
}

export const rirText = (rir: number) => (rir >= 4 ? 'noch 4 oder mehr' : rir <= 0 ? 'keine mehr' : `noch ca. ${rir}`);

/**
 * What the coach says. `target` = planned reps in reserve. `said` = lowest
 * estimate announced so far in this set (every step is announced once).
 */
export function fatigueCue(f: FatigueEstimate | null, target: number, said: number): { text: string; stop: boolean } | null {
  if (!f || f.rir >= said || f.rir >= 4) return null;
  const words = ['', 'eine', 'zwei', 'drei'];
  if (f.rir <= Math.max(0, target)) return { text: f.rir > 0 ? `Satz beenden, noch etwa ${words[f.rir]} drin` : 'Satz beenden', stop: true };
  return { text: f.rir === 1 ? 'Noch etwa eine drin' : `Noch etwa ${words[f.rir]} drin`, stop: false };
}

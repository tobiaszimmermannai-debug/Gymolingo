/**
 * Warm-up set suggestions for a working weight: few reps, rising load, never
 * close to the working weight. Weights are rounded to what the equipment offers.
 */
import type { ExerciseDef } from '../types';
import { roundToIncrement } from './oneRm';

export interface WarmupSet {
  weight_kg: number;
  reps: number;
}

/** rest after a warm-up set (seconds) */
export const WARMUP_REST_SECONDS = 60;
/** empty Olympic bar / typical counterbalanced smith bar */
const BAR_KG = 20;

export interface WarmupOptions {
  /** the same muscles already did working sets in this workout: one ramp-up set is enough */
  alreadyWarm?: boolean;
}

export function warmupSets(ex: Pick<ExerciseDef, 'equipment' | 'category' | 'is_bodyweight' | 'increment_kg'>, workingWeight: number, opts: WarmupOptions = {}): WarmupSet[] {
  if (!(workingWeight > 0) || ex.category === 'cardio') return [];
  const bar = ex.equipment === 'barbell' || ex.equipment === 'smith';
  const inc = ex.increment_kg > 0 ? ex.increment_kg : 2.5;

  // added load on a bodyweight exercise (dips, pull-ups): one set without the extra weight
  if (ex.is_bodyweight) return opts.alreadyWarm ? [] : [{ weight_kg: 0, reps: 5 }];

  let plan: [share: number, reps: number][];
  if (ex.category === 'isolation') plan = opts.alreadyWarm ? [] : [[0.5, 10]];
  else if (opts.alreadyWarm) plan = [[0.7, 4]];
  else if (bar && workingWeight >= 100) plan = [[0, 10], [0.4, 6], [0.6, 4], [0.75, 3], [0.88, 1]];
  else if (bar && workingWeight >= 60) plan = [[0, 10], [0.5, 6], [0.7, 4], [0.85, 2]];
  else if (bar && workingWeight >= 40) plan = [[0, 10], [0.75, 4]];
  else plan = [[0.5, 8], [0.75, 4]];

  const out: WarmupSet[] = [];
  for (const [share, reps] of plan) {
    let w = roundToIncrement(workingWeight * share, bar ? 2.5 : inc);
    // curls and similar also use fixed short bars below 20 kg, presses and squats start with the empty bar
    if (bar && ex.category !== 'isolation') w = Math.max(BAR_KG, w);
    const prev = out[out.length - 1]?.weight_kg ?? 0;
    if (w <= prev || w > workingWeight * 0.92 || w <= 0) continue;
    out.push({ weight_kg: w, reps });
  }
  return out;
}

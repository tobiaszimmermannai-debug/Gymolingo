/**
 * "Gerät besetzt": replacement exercises for the same muscle (with a start
 * weight) and exercises from the plan that can be done in the meantime.
 */
import type { Equipment, ExerciseDef, MuscleGroup } from '../types';
import { FORM_FOR_EXERCISE } from '../form/exercises';
import { floorToIncrement } from './oneRm';

/**
 * Rough load of an exercise for one and the same person (bench press = 100).
 * Dumbbell values are per dumbbell, like in the workout log. Only used to
 * guess a first weight for an exercise that was never logged.
 */
const LOAD_INDEX: Record<string, number> = {
  'bench-press': 100, 'incline-bench-press': 80, 'db-bench-press': 36, 'incline-db-press': 32, 'machine-chest-press': 80, 'smith-incline-press': 75, 'cable-fly': 15, 'pec-deck': 55, 'db-fly': 14,
  deadlift: 145, 'barbell-row': 75, 'db-row': 36, 'lat-pulldown': 70, 'close-grip-pulldown': 70, 'seated-cable-row': 70, 'machine-row': 65, 'straight-arm-pulldown': 30, shrug: 36,
  'overhead-press': 55, 'db-shoulder-press': 22, 'machine-shoulder-press': 50, 'lateral-raise': 10, 'cable-lateral-raise': 7.5, 'reverse-fly': 40, 'face-pull': 25,
  'barbell-curl': 35, 'db-curl': 14, 'hammer-curl': 16, 'cable-curl': 30, 'preacher-curl': 30, 'triceps-pushdown': 30, 'overhead-triceps-extension': 25, 'db-triceps-extension': 20, 'skull-crusher': 30, 'close-grip-bench': 82, 'wrist-curl': 12,
  squat: 125, 'front-squat': 98, 'hack-squat': 110, 'leg-press': 200, 'bulgarian-split-squat': 20, lunge: 20, 'leg-extension': 55, 'goblet-squat': 32, 'romanian-deadlift': 100, 'db-romanian-deadlift': 36, 'lying-leg-curl': 45, 'seated-leg-curl': 50,
  'hip-thrust': 125, 'hip-abduction': 60, 'hip-adduction': 60, 'standing-calf-raise': 90, 'seated-calf-raise': 50, 'kb-swing': 20, 'cable-crunch': 40,
};

/** first weight for `to`, derived from the working weight of `from`; deliberately low. null = unknown */
export function transferWeight(from: Pick<ExerciseDef, 'id'>, to: Pick<ExerciseDef, 'id' | 'increment_kg' | 'is_bodyweight'>, weight: number): number | null {
  if (to.is_bodyweight) return 0;
  const a = LOAD_INDEX[from.id];
  const b = LOAD_INDEX[to.id];
  if (!a || !b || !(weight > 0)) return null;
  const inc = to.increment_kg > 0 ? to.increment_kg : 2.5;
  return Math.max(inc, floorToIncrement(((weight * b) / a) * 0.85, inc));
}

/** muscles that stand in for each other when nothing better is free */
const RELATED: Partial<Record<MuscleGroup, MuscleGroup[]>> = { back: ['lats'], lats: ['back'], glutes: ['hamstrings'], hamstrings: ['glutes'], lower_back: ['hamstrings', 'glutes'], adductors: ['quads'], traps: ['back'], forearms: ['biceps'] };

export interface AlternativeOptions {
  /** exercises already in the workout */
  exclude?: string[];
  /** equipment the user has (empty = everything) */
  equipment?: Equipment[];
  /** exercises with a training history are preferred: the weight is known */
  known?: string[];
  limit?: number;
}

export function alternativesFor(ex: ExerciseDef, catalog: ExerciseDef[], opts: AlternativeOptions = {}): ExerciseDef[] {
  const exclude = new Set([ex.id, ...(opts.exclude ?? [])]);
  const known = new Set(opts.known ?? []);
  const eq = opts.equipment?.length ? new Set<Equipment>([...opts.equipment, 'bodyweight']) : null;
  const pattern = FORM_FOR_EXERCISE[ex.id];
  return catalog
    .filter((c) => !exclude.has(c.id) && c.category !== 'cardio' && (!eq || eq.has(c.equipment)))
    .map((c) => {
      const same = c.primary_muscle === ex.primary_muscle;
      if (!same && !RELATED[ex.primary_muscle]?.includes(c.primary_muscle)) return { c, score: 0 };
      let score = same ? 10 : 4;
      if (c.category === ex.category) score += 4;
      if (pattern && FORM_FOR_EXERCISE[c.id] === pattern) score += 3;
      score += c.secondary_muscles.filter((m) => ex.secondary_muscles.includes(m)).length;
      // the station is taken, so another kind of equipment helps most
      if (c.equipment !== ex.equipment) score += 4;
      if (known.has(c.id)) score += 2.5;
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name, 'de'))
    .slice(0, opts.limit ?? 4)
    .map((x) => x.c);
}

const SMALL: MuscleGroup[] = ['abs', 'calves', 'forearms', 'rear_delts', 'biceps', 'triceps'];
const overlaps = (a: ExerciseDef, b: ExerciseDef) => a.primary_muscle === b.primary_muscle || a.secondary_muscles.includes(b.primary_muscle) || b.secondary_muscles.includes(a.primary_muscle);

export interface MeantimeInput {
  busy: ExerciseDef;
  /** exercises of the running workout that still have open sets, in order */
  open: ExerciseDef[];
  /** exercises of the active plan's other days, with the name of the day */
  plan: { exercise: ExerciseDef; day: string }[];
  /** ids already in the workout */
  inSession: string[];
}

export interface MeantimeSuggestion {
  exercise: ExerciseDef;
  source: 'today' | 'plan';
  /** plan day (source = plan) */
  day?: string;
  /** does not tire the muscles of the exercise that has to wait */
  fresh: boolean;
}

/** What to do until the station is free: first the rest of today's workout, then small exercises from other plan days. */
export function meantimeExercises({ busy, open, plan, inSession }: MeantimeInput): MeantimeSuggestion[] {
  const today = open
    .filter((e) => e.id !== busy.id)
    // keep the order of the plan where possible: small isolation work would tire the muscles for the big lifts
    .map((e, i) => ({ e, score: (overlaps(e, busy) ? 0 : 4) + (e.equipment !== busy.equipment ? 1 : 0) - (e.category === 'isolation' ? 1 : 0) - i * 0.5 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ e }): MeantimeSuggestion => ({ exercise: e, source: 'today', fresh: !overlaps(e, busy) }));

  const seen = new Set([...inSession, busy.id]);
  const other: { p: { exercise: ExerciseDef; day: string }; score: number }[] = [];
  for (const p of plan) {
    const e = p.exercise;
    if (seen.has(e.id) || overlaps(e, busy) || open.some((o) => overlaps(o, e))) continue;
    seen.add(e.id);
    // big lifts stay on their own day
    if (e.category === 'compound' && !SMALL.includes(e.primary_muscle)) continue;
    other.push({ p, score: (SMALL.includes(e.primary_muscle) ? 3 : 0) + (e.equipment !== busy.equipment ? 2 : 0) + (e.is_bodyweight ? 1 : 0) });
  }
  other.sort((a, b) => b.score - a.score);
  return [...today, ...other.slice(0, 2).map(({ p }): MeantimeSuggestion => ({ exercise: p.exercise, source: 'plan', day: p.day, fresh: true }))];
}

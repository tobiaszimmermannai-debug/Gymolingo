import { describe, expect, it } from 'vitest';
import {
  adjustForReadiness,
  alternativesFor,
  estimateFatigue,
  EXERCISE_MAP,
  EXERCISES,
  fatigueCue,
  liftPhase,
  liftSpeed,
  meantimeExercises,
  parseSpokenSet,
  readinessLevel,
  readinessReason,
  suggestProgression,
  techniqueOverview,
  techniqueSummary,
  transferWeight,
  warmupSets,
  type TechniqueEntry,
} from '../src';

const ex = (id: string) => EXERCISE_MAP[id];

describe('warm-up sets', () => {
  it('ramps up to a heavy squat, starting with the empty bar', () => {
    const w = warmupSets(ex('squat'), 100);
    expect(w[0]).toEqual({ weight_kg: 20, reps: 10 });
    expect(w.map((s) => s.weight_kg)).toEqual([20, 40, 60, 75, 87.5]);
    expect(w.at(-1)!.reps).toBe(1);
  });

  it('is short for light weights, machines and isolation', () => {
    expect(warmupSets(ex('bench-press'), 40)).toEqual([{ weight_kg: 20, reps: 10 }, { weight_kg: 30, reps: 4 }]);
    expect(warmupSets(ex('leg-press'), 120)).toHaveLength(2);
    expect(warmupSets(ex('leg-extension'), 50)).toEqual([{ weight_kg: 25, reps: 10 }]);
  });

  it('never repeats a weight, never reaches the working weight', () => {
    for (const e of EXERCISES)
      for (const kg of [5, 12.5, 22.5, 40, 62.5, 100, 180]) {
        const w = warmupSets(e, kg);
        for (let i = 0; i < w.length; i++) {
          if (!e.is_bodyweight) expect(w[i].weight_kg, `${e.id} ${kg}`).toBeLessThan(kg);
          if (i) expect(w[i].weight_kg, `${e.id} ${kg}`).toBeGreaterThan(w[i - 1].weight_kg);
        }
      }
  });

  it('one ramp-up set when the muscles are warm already, none without weight', () => {
    expect(warmupSets(ex('incline-bench-press'), 80, { alreadyWarm: true })).toEqual([{ weight_kg: 55, reps: 4 }]);
    expect(warmupSets(ex('leg-extension'), 50, { alreadyWarm: true })).toEqual([]);
    expect(warmupSets(ex('push-up'), 0)).toEqual([]);
    expect(warmupSets(ex('dips'), 20)).toEqual([{ weight_kg: 0, reps: 5 }]);
  });
});

describe('daily form', () => {
  it('levels from sleep and energy', () => {
    expect(readinessLevel(null, null)).toBeNull();
    expect(readinessLevel(8, 4)).toBe('normal');
    expect(readinessLevel(5.5, 3)).toBe('lighter');
    expect(readinessLevel(5.5, 4)).toBe('normal');
    expect(readinessLevel(4, 2)).toBe('easy');
    expect(readinessLevel(7, 1)).toBe('lighter');
    expect(readinessReason(5.5, 2)).toBe('5,5 h Schlaf, Energie: Müde');
  });

  const cfg = { rep_min: 6, rep_max: 10, target_sets: 3, target_rir: 2, increment_kg: 2.5, is_bodyweight: false };
  const hist = (weight: number, reps: number[]) => [{ date: '2026-12-01', sets: reps.map((r) => ({ weight_kg: weight, reps: r, rir: 2, set_type: 'working' as const })) }];

  it('takes weight or reps off and keeps the normal case untouched', () => {
    const s = suggestProgression(hist(80, [10, 10, 10]) as never, cfg);
    expect(s.weight_kg).toBe(82.5);
    expect(adjustForReadiness(s, 'normal', cfg)).toBe(s);
    const l = adjustForReadiness(s, 'lighter', cfg);
    expect(l).toMatchObject({ kind: 'hold', weight_kg: 75 });
    expect(l.reps).toHaveLength(3);
    const e = adjustForReadiness(s, 'easy', cfg);
    expect(e.weight_kg).toBe(70);
    expect(e.reps).toHaveLength(2);
    expect(e.rationale).toContain('2 statt 3 Sätze');
  });

  it('small dumbbells: fewer reps instead of a big weight jump', () => {
    const c = { ...cfg, increment_kg: 2 };
    const s = suggestProgression(hist(8, [8, 8, 8]) as never, c);
    const l = adjustForReadiness(s, 'lighter', c);
    expect(l.weight_kg).toBe(8);
    expect(l.reps).toEqual([6, 6, 6]);
  });

  it('does not touch a first session', () => {
    const s = suggestProgression([], cfg);
    expect(adjustForReadiness(s, 'easy', cfg)).toBe(s);
  });
});

describe('station is taken', () => {
  it('suggests the same muscle on other equipment', () => {
    const alt = alternativesFor(ex('bench-press'), EXERCISES);
    expect(alt.every((a) => a.primary_muscle === 'chest')).toBe(true);
    expect(alt[0].id).toBe('db-bench-press');
    expect(alt.some((a) => a.id === 'bench-press')).toBe(false);
  });

  it('respects equipment and exercises already in the workout', () => {
    const alt = alternativesFor(ex('bench-press'), EXERCISES, { equipment: ['dumbbell'], exclude: ['db-bench-press'], limit: 10 });
    expect(alt.every((a) => a.equipment === 'dumbbell' || a.equipment === 'bodyweight')).toBe(true);
    expect(alt.map((a) => a.id)).not.toContain('db-bench-press');
  });

  it('every exercise has a replacement', () => {
    for (const e of EXERCISES.filter((x) => x.category !== 'cardio')) expect(alternativesFor(e, EXERCISES).length, e.id).toBeGreaterThan(0);
  });

  it('start weight: conservative and rounded', () => {
    expect(transferWeight(ex('bench-press'), ex('db-bench-press'), 80)).toBe(24);
    expect(transferWeight(ex('bench-press'), ex('push-up'), 80)).toBe(0);
    expect(transferWeight({ id: 'own' }, ex('db-bench-press'), 80)).toBeNull();
  });

  it('meantime: open exercises of today first, then small ones from other days', () => {
    const r = meantimeExercises({
      busy: ex('bench-press'),
      open: [ex('bench-press'), ex('overhead-press'), ex('lat-pulldown')],
      plan: [
        { exercise: ex('squat'), day: 'Unterkörper' },
        { exercise: ex('standing-calf-raise'), day: 'Unterkörper' },
        { exercise: ex('hanging-leg-raise'), day: 'Unterkörper' },
      ],
      inSession: ['bench-press', 'overhead-press', 'lat-pulldown'],
    });
    expect(r[0]).toMatchObject({ source: 'today', fresh: true });
    expect(r[0].exercise.id).toBe('lat-pulldown');
    expect(r.find((x) => x.exercise.id === 'overhead-press')).toMatchObject({ source: 'today', fresh: false });
    // rows before curls, even though curls need different equipment
    const order = meantimeExercises({ busy: ex('bench-press'), open: ['barbell-row', 'lat-pulldown', 'db-curl'].map(ex), plan: [], inSession: [] }).map((x) => x.exercise.id);
    expect(order).toHaveLength(3);
    expect(order[2]).toBe('db-curl');
    const plan = r.filter((x) => x.source === 'plan').map((x) => x.exercise.id);
    expect(plan).toContain('hanging-leg-raise');
    expect(plan).toContain('standing-calf-raise');
    expect(plan).not.toContain('squat');
  });
});

describe('spoken sets', () => {
  const cases: [string, number | null, number | null, number | null][] = [
    ['80 Kilo, 8 Wiederholungen', 80, 8, null],
    ['80 kg 8 Wdh', 80, 8, null],
    ['80kg x 8', 80, 8, null],
    ['achtzig Kilo acht Wiederholungen', 80, 8, null],
    ['82,5 mal 8', 82.5, 8, null],
    ['zweiundachtzig Komma fünf Kilo acht Mal', 82.5, 8, null],
    ['zweiundzwanzigeinhalb Kilo zwölf Wiederholungen', 22.5, 12, null],
    ['hundertzwanzig Kilo fünf Wiederholungen', 120, 5, null],
    ['8 Wiederholungen mit 80 Kilo', 80, 8, null],
    ['80 Kilo 8 Wiederholungen 2 im Tank', 80, 8, 2],
    ['80 Kilo 8 Wiederholungen noch zwei in Reserve', 80, 8, 2],
    ['80 kg, 8 Wiederholungen, RIR 1', 80, 8, 1],
    ['12 mal', null, 12, null],
    ['zwölf Wiederholungen', null, 12, null],
    ['80 8', 80, 8, null],
    ['10', null, 10, null],
    ['100 Kilo', 100, null, null],
    ['null Kilo zehn Wiederholungen', 0, 10, null],
    ['7.5 Kilo mal 15', 7.5, 15, null],
    ['hallo', null, null, null],
    ['', null, null, null],
  ];
  it.each(cases)('%s', (text, weight_kg, reps, rir) => {
    expect(parseSpokenSet(text)).toEqual({ weight_kg, reps, rir });
  });
});

describe('fatigue', () => {
  it('needs four reps, stays quiet while the speed holds', () => {
    expect(estimateFatigue([100, 98, 97])).toBeNull();
    expect(estimateFatigue([100, 104, 98, 96, 99])).toMatchObject({ rir: 4 });
    expect(estimateFatigue([null, 100, undefined, 98, 97])).toBeNull();
  });

  it('falls step by step as the reps get slower', () => {
    const set = [100, 102, 98, 90, 80, 70, 58, 46, 38];
    const rirs = set.map((_, i) => estimateFatigue(set.slice(0, i + 1))?.rir ?? null);
    const seen = rirs.filter((x): x is number => x !== null);
    expect(seen).toEqual([...seen].sort((a, b) => b - a));
    expect(seen.at(-1)).toBeLessThanOrEqual(1);
  });

  it('one slow rep alone is no fatigue', () => {
    expect(estimateFatigue([100, 100, 100, 100, 45])!.rir).toBeGreaterThanOrEqual(3);
  });

  it('coach: every step once, stop at the planned reserve', () => {
    expect(fatigueCue(estimateFatigue([100, 100, 98, 97]), 2, 9)).toBeNull();
    expect(fatigueCue({ lossPct: 28, rir: 3 }, 2, 9)).toEqual({ text: 'Noch etwa drei drin', stop: false });
    expect(fatigueCue({ lossPct: 28, rir: 3 }, 2, 3)).toBeNull();
    expect(fatigueCue({ lossPct: 38, rir: 2 }, 2, 3)).toMatchObject({ stop: true });
    expect(fatigueCue({ lossPct: 60, rir: 0 }, 0, 1)).toEqual({ text: 'Satz beenden', stop: true });
  });

  it('lifting speed: only the lifting phase counts', () => {
    // 1 s down, 0.5 s up, range 100
    const track = [...Array.from({ length: 31 }, (_, i) => ({ t: i * 33.33, d: i * (100 / 30) })), ...Array.from({ length: 15 }, (_, i) => ({ t: 1000 + (i + 1) * 33.33, d: 100 - (i + 1) * (100 / 15) }))];
    expect(liftSpeed(track, 100, 'out')).toBeCloseTo(100, -1);
    expect(liftSpeed(track, 100, 'back')).toBeCloseTo(200, -1);
    expect(liftSpeed([], 100, 'out')).toBeNull();
    expect(liftPhase('squat')).toBe('back');
    expect(liftPhase('curl')).toBe('out');
    expect(liftPhase('tricepsdown')).toBe('out');
  });
});

describe('technique history', () => {
  const entry = (at: string, good: number, ok: number, bad: number, cues: Record<string, number> = {}, item = 'squat'): TechniqueEntry => ({ id: at + item, at, item, label: item, exercise: 'squat', good, ok, bad, cues });
  const list = [
    entry('2026-12-01T10:00:00', 4, 2, 4, { 'Zu flach, tiefer gehen': 6 }),
    entry('2026-12-08T10:00:00', 6, 2, 2, { 'Zu flach, tiefer gehen': 3, 'Fersen am Boden lassen': 1 }),
    entry('2026-12-15T10:00:00', 4, 1, 0, { 'Fersen am Boden lassen': 1 }),
    entry('2026-12-15T10:05:00', 5, 0, 0),
    entry('2026-12-16T10:00:00', 0, 0, 0, {}, 'plank'),
  ];

  it('one point per day, trend and most common mistake', () => {
    const s = techniqueSummary(list, 'squat')!;
    expect(s.series).toEqual([{ x: '2026-12-01', y: 40 }, { x: '2026-12-08', y: 60 }, { x: '2026-12-15', y: 90 }]);
    expect(s).toMatchObject({ lastPct: 90, prevPct: 50, delta: 40, sets: 4, reps: 30 });
    expect(s.topCue).toMatchObject({ cue: 'Zu flach, tiefer gehen', count: 9, share: 30 });
  });

  it('ignores sets without graded reps', () => {
    expect(techniqueSummary(list, 'plank')).toBeNull();
    expect(techniqueOverview(list).map((x) => x.item)).toEqual(['squat']);
  });
});

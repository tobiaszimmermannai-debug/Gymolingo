/** Technique history: one small entry per finished set, stored on this device only. */
import { useMemo } from 'react';
import { techniqueOverview, type FormExerciseId, type RepResult, type TechniqueEntry } from '@gymolingo/core';
import { setPrefs, useDB, uuid } from '@/data/store';

/** oldest entries are dropped (the list is saved together with the settings) */
const MAX_ENTRIES = 300;
/** fewer reps say nothing about the technique */
const MIN_REPS = 3;
const EMPTY: TechniqueEntry[] = [];

export const useTechnique = () => useDB((s) => s.prefs.technique) ?? EMPTY;

export function useTechniqueOverview() {
  const list = useTechnique();
  return useMemo(() => techniqueOverview(list), [list]);
}

/** returns false when there were too few reps (they can still be part of the next call) */
export function logTechnique(p: { item: string; label: string; exercise: FormExerciseId; results: RepResult[]; lossPct: number | null }): boolean {
  if (p.results.length < MIN_REPS) return false;
  const cues: Record<string, number> = {};
  for (const r of p.results) if (r.status !== 'good') cues[r.cue] = (cues[r.cue] ?? 0) + 1;
  const count = (st: RepResult['status']) => p.results.filter((r) => r.status === st).length;
  const entry: TechniqueEntry = { id: uuid(), at: new Date().toISOString(), item: p.item, label: p.label, exercise: p.exercise, good: count('good'), ok: count('ok'), bad: count('bad'), cues, lossPct: p.lossPct };
  setPrefs({ technique: [...(useDB.getState().prefs.technique ?? []), entry].slice(-MAX_ENTRIES) });
  return true;
}

export const clearTechnique = (item: string) => setPrefs({ technique: (useDB.getState().prefs.technique ?? []).filter((e) => e.item !== item) });

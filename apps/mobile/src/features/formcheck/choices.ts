/** Exercise choices for the form check: the user's own exercises first, then the whole catalog. */
import { useMemo } from 'react';
import { EXERCISES, FORM_EXERCISE_MAP, formIdFor, type FormExerciseId } from '@gymolingo/core';
import { useDB } from '@/data/store';

export interface FormChoice {
  /** catalog id, custom exercise id or analysis pattern id ('free') */
  id: string;
  name: string;
  formId: FormExerciseId;
}

/** display name of a catalog / custom exercise or pattern */
export function choiceName(id: string): string {
  const cat = EXERCISES.find((e) => e.id === id);
  if (cat) return cat.name;
  const custom = useDB.getState().tables.custom_exercises[id];
  if (custom && !custom.deleted) return custom.name;
  return FORM_EXERCISE_MAP[id as FormExerciseId]?.label ?? FORM_EXERCISE_MAP.free.label;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');

export function matches(c: FormChoice, q: string): boolean {
  if (!q.trim()) return true;
  const hay = norm(`${c.name} ${FORM_EXERCISE_MAP[c.formId].label} ${EXERCISES.find((e) => e.id === c.id)?.name_en ?? ''}`);
  return norm(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export function useFormChoices(): { mine: FormChoice[]; all: FormChoice[] } {
  const plans = useDB((s) => s.tables.workout_plans);
  const days = useDB((s) => s.tables.plan_days);
  const planEx = useDB((s) => s.tables.plan_exercises);
  const sets = useDB((s) => s.tables.workout_sets);
  const custom = useDB((s) => s.tables.custom_exercises);
  return useMemo(() => {
    const toChoice = (id: string): FormChoice => ({ id, name: choiceName(id), formId: formIdFor(id) });
    // own exercises: active plan (in plan order), then recently trained, then custom ones
    const ids: string[] = [];
    const push = (id: string) => !ids.includes(id) && (EXERCISES.some((e) => e.id === id) || (custom[id] && !custom[id].deleted)) && ids.push(id);
    const activeDays = new Set(
      Object.values(days)
        .filter((d) => !d.deleted && plans[d.plan_id]?.is_active && !plans[d.plan_id]?.deleted)
        .map((d) => d.id),
    );
    Object.values(planEx)
      .filter((p) => !p.deleted && activeDays.has(p.plan_day_id))
      .sort((a, b) => a.sort_order - b.sort_order)
      .forEach((p) => push(p.exercise_id));
    Object.values(sets)
      .filter((s) => !s.deleted)
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
      .forEach((s) => push(s.exercise_id));
    Object.values(custom)
      .filter((c) => !c.deleted)
      .forEach((c) => push(c.id));
    const all = [...EXERCISES.map((e) => e.id), ...Object.values(custom).filter((c) => !c.deleted).map((c) => c.id)]
      .map(toChoice)
      .sort((a, b) => a.name.localeCompare(b.name, 'de'));
    return { mine: ids.map(toChoice), all };
  }, [plans, days, planEx, sets, custom]);
}

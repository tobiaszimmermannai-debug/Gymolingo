/** Settings of the camera form check (device-local preferences). */
import { FORM_EXERCISE_MAP, type FormExerciseId } from '@gymolingo/core';
import type { Ionicons } from '@expo/vector-icons';
import { setPrefs, useDB } from '@/data/store';

export const DEFAULT_MAX_RECORDINGS = 3;
export const MAX_RECORDINGS_LIMIT = 10;

export function useFormSettings() {
  const f = useDB((s) => s.prefs.formCheck);
  const exercise = (f?.exercise && f.exercise in FORM_EXERCISE_MAP ? f.exercise : 'squat') as FormExerciseId;
  return {
    maxRecordings: f?.maxRecordings ?? DEFAULT_MAX_RECORDINGS,
    voice: f?.voice ?? true,
    accuracy: f?.accuracy ?? 'full',
    exercise,
    facing: f?.facing ?? 'user',
  };
}

export function saveFormSettings(patch: NonNullable<ReturnType<typeof useDB.getState>['prefs']['formCheck']>) {
  setPrefs({ formCheck: { ...useDB.getState().prefs.formCheck, ...patch } });
}

type IconName = keyof typeof Ionicons.glyphMap;

export const FORM_ICONS: Record<FormExerciseId, IconName> = {
  squat: 'barbell-outline',
  deadlift: 'barbell-outline',
  bench: 'barbell-outline',
  ohp: 'arrow-up-circle-outline',
  curl: 'barbell-outline',
  lateral: 'resize-outline',
  pushup: 'body-outline',
  lunge: 'walk-outline',
  row: 'swap-vertical-outline',
  free: 'pulse-outline',
};

export const VIEW_LABEL = { side: 'Seitlich', front: 'Frontal', diagonal: 'Schräg' } as const;

export const STATUS_COLORS = { good: '#4ADE80', ok: '#F5B83D', bad: '#FF5C5C', none: '#6E7580' } as const;

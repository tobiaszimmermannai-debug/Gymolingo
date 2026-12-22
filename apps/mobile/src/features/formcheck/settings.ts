/** Settings of the camera form check (device-local preferences). */
import { formIdFor, type FormExerciseId } from '@gymolingo/core';
import type { Ionicons } from '@expo/vector-icons';
import { setPrefs, useDB } from '@/data/store';

export const DEFAULT_MAX_RECORDINGS = 3;
export const MAX_RECORDINGS_LIMIT = 10;
/** countdown choices before the recording starts (seconds) */
export const START_DELAYS = [0, 3, 5, 10, 15] as const;
export const DEFAULT_START_DELAY = 5;

export function useFormSettings() {
  const f = useDB((s) => s.prefs.formCheck);
  /** last picked exercise: catalog id, custom exercise id or analysis pattern id */
  const item = f?.exercise || 'squat';
  const exercise: FormExerciseId = formIdFor(item);
  return {
    item,
    maxRecordings: f?.maxRecordings ?? DEFAULT_MAX_RECORDINGS,
    voice: f?.voice ?? true,
    fatigue: f?.fatigue ?? true,
    accuracy: f?.accuracy ?? 'full',
    exercise,
    facing: f?.facing ?? 'user',
    startDelay: f?.startDelay ?? DEFAULT_START_DELAY,
  };
}

export function saveFormSettings(patch: NonNullable<ReturnType<typeof useDB.getState>['prefs']['formCheck']>) {
  setPrefs({ formCheck: { ...useDB.getState().prefs.formCheck, ...patch } });
}

type IconName = keyof typeof Ionicons.glyphMap;

const ICONS: Partial<Record<FormExerciseId, IconName>> = {
  ohp: 'arrow-up-circle-outline',
  lateral: 'resize-outline',
  fly: 'resize-outline',
  reversefly: 'resize-outline',
  pushup: 'body-outline',
  dips: 'body-outline',
  pullup: 'body-outline',
  plank: 'timer-outline',
  crunch: 'body-outline',
  legraise: 'body-outline',
  lunge: 'walk-outline',
  calf: 'footsteps-outline',
  row: 'swap-vertical-outline',
  seatedrow: 'swap-vertical-outline',
  free: 'locate-outline',
};

export const formIcon = (id: FormExerciseId): IconName => ICONS[id] ?? 'barbell-outline';

export const VIEW_LABEL = { side: 'Seitlich', front: 'Frontal', diagonal: 'Schräg' } as const;

export const STATUS_COLORS = { good: '#43C97A', ok: '#F2B544', bad: '#F2555A', none: '#6E6E77' } as const;

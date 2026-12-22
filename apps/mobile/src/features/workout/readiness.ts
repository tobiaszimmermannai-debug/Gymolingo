import { readinessLevel, todayISO, type ReadinessLevel } from '@gymolingo/core';
import { useDB } from '@/data/store';

export interface TodayReadiness {
  sleep: number | null;
  energy: number | null;
  /** level that applies to the suggestions (null = unknown or turned off) */
  active: ReadinessLevel | null;
  level: ReadinessLevel | null;
  off: boolean;
  skipped: boolean;
}

/** Sleep and energy of today (asked before the workout or taken from today's check-in). */
export function useReadiness(): TodayReadiness {
  const today = todayISO();
  const row = useDB((s) => Object.values(s.tables.daily_checkins).find((c) => !c.deleted && c.date === today));
  const off = useDB((s) => s.prefs.readinessOff === today);
  const skipped = useDB((s) => s.prefs.readinessSkip === today);
  const sleep = row?.sleep_hours == null ? null : Number(row.sleep_hours);
  const energy = row?.energy ?? null;
  const level = readinessLevel(sleep, energy);
  return { sleep, energy, level, off, skipped, active: off ? null : level };
}

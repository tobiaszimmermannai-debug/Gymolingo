/**
 * Training by daily form: last night's sleep and today's energy make the
 * suggestion lighter on bad days. Good days follow the normal progression.
 */
import { formatKg, formatNumberDE } from '../format';
import type { ProgressionConfig, ProgressionSuggestion } from './progression';
import { floorToIncrement } from './oneRm';

export type ReadinessLevel = 'normal' | 'lighter' | 'easy';

export const ENERGY_LABELS_DE = ['Leer', 'Müde', 'Okay', 'Gut', 'Top'] as const;

/** null = nothing known yet */
export function readinessLevel(sleepHours: number | null, energy: number | null): ReadinessLevel | null {
  if (sleepHours === null && energy === null) return null;
  let points = 0;
  if (sleepHours !== null) points += sleepHours < 5 ? 2 : sleepHours < 6 ? 1 : 0;
  if (energy !== null) points += energy <= 1 ? 2 : energy === 2 ? 1 : energy >= 4 ? -1 : 0;
  return points >= 3 ? 'easy' : points >= 1 ? 'lighter' : 'normal';
}

/** "5 h Schlaf, Energie: Müde" */
export function readinessReason(sleepHours: number | null, energy: number | null): string {
  const parts: string[] = [];
  if (sleepHours !== null) parts.push(`${sleepHours < 5 ? 'unter 5' : formatNumberDE(sleepHours)} h Schlaf`);
  if (energy !== null) parts.push(`Energie: ${ENERGY_LABELS_DE[Math.max(0, Math.min(4, Math.round(energy) - 1))]}`);
  return parts.join(', ');
}

export const READINESS_TITLE_DE: Record<ReadinessLevel, string> = {
  normal: 'Normal trainieren',
  lighter: 'Heute etwas leichter',
  easy: 'Heute deutlich leichter',
};

export const READINESS_TEXT_DE: Record<ReadinessLevel, string> = {
  normal: 'Deine normalen Vorschläge gelten.',
  lighter: 'Rund 5 % weniger Gewicht, sonst 2 Wiederholungen weniger.',
  easy: 'Rund 10 % weniger Gewicht und pro Übung ein Satz weniger.',
};

export function adjustForReadiness(s: ProgressionSuggestion, level: ReadinessLevel | null, cfg: Pick<ProgressionConfig, 'rep_min' | 'rep_max' | 'target_sets' | 'increment_kg'>): ProgressionSuggestion {
  // nothing to base it on, or already a light session
  if (level === null || level === 'normal' || !s.last || s.kind === 'deload' || s.kind === 'first_time') return s;
  const inc = cfg.increment_kg > 0 ? cfg.increment_kg : 2.5;
  const base = Math.min(s.weight_kg, s.last.weight_kg);
  const nSets = Math.max(1, cfg.target_sets - (level === 'easy' && cfg.target_sets > 1 ? 1 : 0));
  const lastReps = s.last.reps.map((r) => Math.max(1, Math.min(r, cfg.rep_max)));
  const reps = Array.from({ length: nSets }, (_, i) => lastReps[i] ?? lastReps[lastReps.length - 1] ?? cfg.rep_min);

  const target = floorToIncrement(base * (level === 'easy' ? 0.9 : 0.95), inc);
  const maxDrop = level === 'easy' ? 0.2 : 0.125;
  const lighter = base > 0 && target > 0 && target < base && (base - target) / base <= maxDrop;
  const setsText = nSets < cfg.target_sets ? `, ${nSets} statt ${cfg.target_sets} Sätze` : '';
  if (lighter) {
    return { ...s, kind: 'hold', weight_kg: target, reps, rationale: `Heute leichter wegen deiner Tagesform: ${formatKg(target)} statt ${formatKg(s.weight_kg)}${setsText}. Beim nächsten Mal geht es normal weiter.` };
  }
  // small weights: the next lower step would be too big a jump, so take reps off instead
  return { ...s, kind: 'hold', weight_kg: base, reps: reps.map((r) => Math.max(1, r - 2)), rationale: `Heute leichter wegen deiner Tagesform: gleiches Gewicht, 2 Wiederholungen weniger${setsText}. Beim nächsten Mal geht es normal weiter.` };
}

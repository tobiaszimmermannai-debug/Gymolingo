/** Which workouts to offer when starting: the ones trained lately, not everything ever planned. */
import { addDays, type ISODate } from '../dates';
import type { WorkoutSession } from '../types';

export const MAX_RECOMMENDED_DAYS = 5;
const WINDOW_DAYS = 14;

/**
 * Up to five different plan days, last trained first.
 * - With at least two weeks of history: only what was trained within the last 14 days
 *   (somebody who keeps doing the same three gets three).
 * - Before that the list is filled up with the days of the active plan.
 * - After a break of more than two weeks: the last five ever trained.
 * `available`: plan days that still exist and have exercises.
 */
export function recommendPlanDays(sessions: Pick<WorkoutSession, 'plan_day_id' | 'date' | 'started_at' | 'status' | 'deleted'>[], available: string[], activePlanDays: string[], today: ISODate, max = MAX_RECOMMENDED_DAYS): string[] {
  const exists = new Set(available);
  const done = sessions
    .filter((s) => !s.deleted && s.status === 'completed' && s.plan_day_id !== null && exists.has(s.plan_day_id) && s.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date) || b.started_at.localeCompare(a.started_at));
  const distinct = (list: typeof done) => [...new Set(list.map((s) => s.plan_day_id!))];

  const from = addDays(today, -WINDOW_DAYS);
  const lately = distinct(done.filter((s) => s.date > from));
  const result = lately.length ? lately : distinct(done);
  const first = done[done.length - 1];
  if (!first || first.date > from) for (const id of activePlanDays) if (exists.has(id) && !result.includes(id)) result.push(id);
  return result.slice(0, max);
}

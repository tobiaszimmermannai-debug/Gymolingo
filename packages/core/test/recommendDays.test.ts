import { describe, expect, it } from 'vitest';
import { addDays, recommendPlanDays } from '../src';

const today = '2026-12-29';
const s = (day: string | null, ago: number, over: object = {}) => ({ plan_day_id: day, date: addDays(today, -ago), started_at: `${addDays(today, -ago)}T10:00:00Z`, status: 'completed' as const, deleted: false, ...over });
const all = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const plan = ['a', 'b', 'c', 'd'];

describe('recommendPlanDays', () => {
  it('offers at most the last five different workouts, newest first', () => {
    expect(recommendPlanDays([s('a', 30), s('a', 1), s('b', 2), s('c', 3), s('a', 4), s('d', 5), s('e', 6), s('f', 7)], all, plan, today)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('after two weeks only what is really done', () => {
    expect(recommendPlanDays([s('d', 40), s('c', 20), s('a', 9), s('b', 6), s('a', 3)], all, plan, today)).toEqual(['a', 'b']);
    expect(recommendPlanDays([s('b', 15), s('a', 2)], all, plan, today)).toEqual(['a']);
    // exactly two weeks ago is outside the window but counts as history
    expect(recommendPlanDays([s('b', 14), s('a', 13)], all, plan, today)).toEqual(['a']);
  });
  it('fills up from the active plan during the first two weeks', () => {
    expect(recommendPlanDays([], all, plan, today)).toEqual(plan);
    expect(recommendPlanDays([s('c', 2)], all, plan, today)).toEqual(['c', 'a', 'b', 'd']);
    expect(recommendPlanDays([s('g', 2)], all, [...plan, 'e'], today)).toHaveLength(5);
  });
  it('after a break: the last ones trained', () => {
    expect(recommendPlanDays([s('a', 60), s('b', 50)], all, plan, today)).toEqual(['b', 'a']);
  });
  it('ignores deleted plan days, free, unfinished and deleted workouts', () => {
    expect(recommendPlanDays([s('a', 20), s('x', 1), s(null, 1), s('b', 1, { status: 'discarded' }), s('c', 1, { deleted: true }), s('d', 3)], all, plan, today)).toEqual(['d']);
  });
});

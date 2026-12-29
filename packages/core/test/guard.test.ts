import { describe, expect, it } from 'vitest';
import { AGREE_MAX, createBodyGuard, poseDistance, rotateBack, type Landmark } from '../src';

const P: Record<number, [number, number]> = { 11: [0.45, 0.3], 12: [0.55, 0.3], 13: [0.42, 0.42], 14: [0.58, 0.42], 15: [0.42, 0.52], 16: [0.58, 0.52], 23: [0.47, 0.55], 24: [0.53, 0.55], 25: [0.47, 0.72], 26: [0.53, 0.72] };
const pose = (over: Record<number, [number, number]> = {}, hidden: number[] = []): Landmark[] =>
  Array.from({ length: 33 }, (_, i) => {
    const [x, y] = over[i] ?? P[i] ?? [0.5, 0.5];
    return { x, y, visibility: hidden.includes(i) ? 0.1 : 0.9 };
  });

describe('poseDistance', () => {
  it('is small for the same body, also with left and right mixed up', () => {
    expect(poseDistance(pose(), pose(), 0.6)).toBe(0);
    const swapped = pose(Object.fromEntries(Object.entries(P).map(([j, p]) => [Number(j) % 2 ? Number(j) + 1 : Number(j) - 1, p])));
    expect(poseDistance(pose(), swapped, 0.6)).toBeCloseTo(0);
  });
  it('is large when arms and shoulders sit on the rack', () => {
    const rack = pose({ 11: [0.7, 0.1], 12: [0.75, 0.1], 13: [0.72, 0.2], 14: [0.8, 0.2], 15: [0.7, 0.05], 16: [0.85, 0.3] });
    expect(poseDistance(pose(), rack, 0.6)!).toBeGreaterThan(AGREE_MAX);
  });
  it('ignores joints hidden for both and handles nobody', () => {
    const far = { 25: [0.9, 0.9], 26: [0.95, 0.9] } as Record<number, [number, number]>;
    expect(poseDistance(pose({}, [25, 26]), pose(far, [25, 26]), 1)).toBe(0);
    expect(poseDistance(pose(), null, 1)).toBeNull();
    expect(poseDistance([], pose(), 1)).toBeNull();
  });
});

it('rotateBack undoes a clockwise turn', () => {
  // right of the centre is below it after a quarter turn clockwise
  const [x, y] = rotateBack(0, 1, 90);
  expect(x).toBeCloseTo(1);
  expect(y).toBeCloseTo(0);
});

describe('body guard', () => {
  const confirmed = () => {
    const g = createBodyGuard();
    for (const t of [0, 200, 400]) g.check(t, 0.03);
    return g;
  };
  it('trusts only after looks from several angles and then checks rarely', () => {
    const g = createBodyGuard();
    expect(g.due(0)).toBe(true);
    g.check(0, 0.03);
    g.check(200, 0.1); // one angle may fail
    g.check(400, 0.03);
    expect(g.trusted).toBe(false);
    g.check(600, 0.03);
    expect(g.trusted).toBe(true);
    expect(g.due(1100)).toBe(false);
    expect(g.due(1500)).toBe(true);
  });
  it('one odd look changes nothing, two close together start a new search', () => {
    const g = confirmed();
    expect(g.check(1300, 0.3)).toBe(false);
    expect(g.trusted).toBe(true);
    expect(g.due(1460)).toBe(true);
    for (const t of [1460, 2400, 3300, 4200]) g.check(t, 0.02);
    expect(g.check(5100, 0.3)).toBe(false);
    expect(g.check(5300, 0.3)).toBe(true);
    expect(g.trusted).toBe(false);
  });
  it('tolerates more once the body is confirmed', () => {
    const g = confirmed();
    for (const t of [1300, 2200, 3100, 4000]) g.check(t, 0.1);
    expect(g.trusted).toBe(true);
  });
  it('never trusts equipment, also when half of the angles agree by chance', () => {
    const g = createBodyGuard();
    // measured on a bench press in a rack
    [0.206, 0.032, 0.053, 0.239, 0.17, 0.055, 0.063, 0.218, 0.154, 0.047].forEach((d, i) => {
      g.check(i * 200, d);
      expect(g.trusted).toBe(false);
    });
  });
});

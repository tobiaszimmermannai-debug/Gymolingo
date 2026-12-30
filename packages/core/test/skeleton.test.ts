import { describe, expect, it } from 'vitest';
import { createSkeletonView, type Landmark } from '../src';

type P = [number, number];
/** side view facing left; the far side (right) slightly shifted, hidden arm and leg */
const side = (over: Record<number, P> = {}, seen: number[] = []): Landmark[] => {
  const n: Record<number, P> = { 11: [0.5, 0.3], 13: [0.48, 0.42], 15: [0.47, 0.54], 23: [0.52, 0.55], 25: [0.5, 0.7], 27: [0.51, 0.86], 29: [0.53, 0.88], 31: [0.46, 0.89] };
  return Array.from({ length: 33 }, (_, i) => {
    const near = n[i % 2 ? i : i - 1];
    const [x, y] = over[i] ?? (near ? [near[0] + (i % 2 ? 0 : 0.03), near[1]] : [0.5, 0.2]);
    const far = i % 2 === 0;
    return { x, y, visibility: far && i !== 12 && i !== 24 && !seen.includes(i) ? 0.2 : 0.95 };
  });
};
const front = () => side({ 12: [0.8, 0.3], 24: [0.72, 0.55] });

describe('skeleton view', () => {
  it('draws one shoulder and one hip in the side view', () => {
    const p = side();
    const d = createSkeletonView()(p, 0.56);
    expect(d.joints).toContain(p[11]);
    expect(d.joints).toContain(p[23]);
    expect(d.joints).not.toContain(p[12]);
    expect(d.joints).not.toContain(p[24]);
    // shoulder-hip once, arm 2, leg 2, foot 3
    expect(d.bones).toHaveLength(8);
    expect(d.joints).toHaveLength(8);
  });
  it('draws both sides from the front', () => {
    const p = front();
    const d = createSkeletonView()(p, 0.56);
    for (const i of [11, 12, 23, 24]) expect(d.joints).toContain(p[i]);
  });
  it('keeps a far leg that is really visible (lunge), starting at the same hip', () => {
    const p = side({ 26: [0.68, 0.75], 28: [0.85, 0.85] }, [26, 28]);
    const d = createSkeletonView()(p, 0.56);
    expect(d.joints).toContain(p[26]);
    expect(d.joints).not.toContain(p[24]);
    expect(d.bones.some(([a, b]) => a === p[23] && b === p[26])).toBe(true);
  });
  it('does not flicker between one and two sides', () => {
    const v = createSkeletonView();
    const torso = 0.25;
    const at = (w: number) => side({ 12: [0.5 + (w * torso) / 0.56, 0.3] });
    expect(v(at(0.36), 0.56).joints.length).toBeGreaterThan(8);
    expect(v(at(0.2), 0.56).joints).toHaveLength(8);
    expect(v(at(0.36), 0.56).joints).toHaveLength(8);
    expect(v(at(0.6), 0.56).joints.length).toBeGreaterThan(8);
  });
  it('copes with an incomplete pose', () => {
    expect(createSkeletonView()([], 0.56)).toEqual({ bones: [], joints: [] });
  });
});

import { describe, expect, it } from 'vitest';
import { createObjectAnalyzer, ObjectTracker, type GrayFrame } from '../src';

const W = 192;
const H = 144;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const background = new Float32Array(W * H).map(() => 70 + rnd() * 40);

/** frame with a striped disc (like a weight plate) at (cx, cy), slightly rotated over time */
function frameWith(cx: number, cy: number, angle = 0): GrayFrame {
  const data = background.slice();
  for (let y = -14; y <= 14; y++)
    for (let x = -14; x <= 14; x++) {
      const r = Math.hypot(x, y);
      if (r > 13) continue;
      const a = Math.atan2(y, x) + angle;
      const v = r < 4 ? 30 : Math.sin(a * 3) > 0 ? 230 : 140;
      const px = Math.round(cx + x);
      const py = Math.round(cy + y);
      if (px >= 0 && py >= 0 && px < W && py < H) data[py * W + px] = v;
    }
  return { data, width: W, height: H };
}

/** reps: hold, then up/down cycles of `amp` px */
function path(reps: number, amp: number, period = 60, drift = 0) {
  const pts: { x: number; y: number; t: number }[] = [];
  let t = 0;
  for (let i = 0; i < 25; i++) pts.push({ x: 96, y: 110, t: (t += 33) });
  for (let r = 0; r < reps; r++) {
    for (let i = 0; i <= period; i++) {
      const k = (1 - Math.cos((2 * Math.PI * i) / period)) / 2;
      pts.push({ x: 96 + drift * Math.sin(Math.PI * k) * (r >= reps - 1 ? 1 : 0), y: 110 - amp * k, t: (t += 33) });
    }
    for (let i = 0; i < 6; i++) pts.push({ x: 96, y: 110, t: (t += 33) });
  }
  for (let i = 0; i < 20; i++) pts.push({ x: 96, y: 110, t: (t += 33) });
  return pts;
}

describe('object tracker', () => {
  it('follows a tapped plate through up-and-down movement and slow rotation', () => {
    const tr = new ObjectTracker();
    const pts = path(3, 70);
    expect(tr.start(frameWith(96, 110), 98, 108)).toBe(true);
    // the tracker snaps to the most textured spot near the tap: follow that offset
    const off = { x: tr.position.x - 96, y: tr.position.y - 110 };
    let maxErr = 0;
    pts.forEach((p, i) => {
      const r = tr.update(frameWith(p.x, p.y, i * 0.01))!;
      maxErr = Math.max(maxErr, Math.hypot(r.x - off.x - p.x, r.y - off.y - p.y));
    });
    expect(maxErr).toBeLessThan(3);
  });

  it('refuses flat areas (nothing to follow)', () => {
    const flat = { data: new Float32Array(W * H).fill(90), width: W, height: H };
    expect(new ObjectTracker().start(flat, 50, 50)).toBe(false);
  });

  it('reports a lost object and finds it again', () => {
    const tr = new ObjectTracker();
    tr.start(frameWith(96, 110), 96, 110);
    const off = { x: tr.position.x - 96, y: tr.position.y - 110 };
    const empty = { data: background.slice(), width: W, height: H };
    let r = tr.update(empty);
    for (let i = 0; i < 12; i++) r = tr.update(empty);
    expect(r!.lost).toBe(true);
    for (let i = 0; i < 3; i++) r = tr.update(frameWith(110, 100));
    expect(r!.lost).toBe(false);
    expect(Math.hypot(r!.x - off.x - 110, r!.y - off.y - 100)).toBeLessThan(3);
  });
});

describe('reps from the object path', () => {
  const runPts = (pts: { x: number; y: number; t: number }[]) => {
    const a = createObjectAnalyzer();
    const reps = [];
    for (const p of pts) {
      const f = a.update(p.t, { x: p.x / W, y: p.y / H }, W / H);
      if (f.rep) reps.push(f.rep);
    }
    return reps;
  };

  it('counts reps of the tracked object', () => {
    const reps = runPts(path(5, 60));
    expect(reps).toHaveLength(5);
    expect(reps.map((r) => `${r.status}:${r.cue}`)).toEqual(Array(5).fill('good:Saubere Wiederholung'));
  });

  it('counts wherever in the movement it is started, with and without a pause between reps', () => {
    for (const fps of [8, 12, 20, 30])
      for (const pause of [0, 300, 2000])
        for (let s = 0; s < 16; s++) {
          const cycle = pause + 1600;
          const a = createObjectAnalyzer();
          for (let t = 0; t < cycle * 5; t += 1000 / fps) {
            const m = (t + (s * cycle) / 16) % cycle;
            const k = m < pause ? 0 : (1 - Math.cos((2 * Math.PI * (m - pause)) / 1600)) / 2;
            a.update(t, { x: 0.5, y: (190 - 110 * k) / 240 }, 4 / 3);
          }
          expect(a.summary().reps, `${fps} fps, ${pause} ms pause, start ${s}/16`).toBeGreaterThanOrEqual(3);
          expect(a.summary().reps).toBeLessThanOrEqual(5);
        }
  });

  it('flags shorter reps and a changed path compared with the first reps', () => {
    const pts = [...path(2, 60)];
    const t0 = pts[pts.length - 1].t;
    const short = path(1, 30).map((p) => ({ ...p, t: p.t + t0 }));
    const r1 = runPts([...pts, ...short]);
    expect(r1[2]).toMatchObject({ status: 'bad', cue: 'Bewegung zu kurz' });
    const r2 = runPts(path(3, 60, 60, 40));
    expect(r2[2].status).not.toBe('good');
  });

  it('notices when reps get much slower (fatigue)', () => {
    const fast = path(2, 60, 45);
    const t0 = fast[fast.length - 1].t;
    const slow = path(1, 60, 90).map((p) => ({ ...p, t: p.t + t0 }));
    const reps = runPts([...fast, ...slow]);
    expect(reps[2]).toMatchObject({ status: 'ok', cue: 'Tempo sinkt, Kraft lässt nach' });
  });

  it('keeps the count when the object is picked again at another spot', () => {
    const a = createObjectAnalyzer();
    let n = 0;
    for (const p of path(2, 60)) n += a.update(p.t, { x: p.x / W, y: p.y / H }, W / H).rep ? 1 : 0;
    a.resume();
    const t0 = 100000;
    for (const p of path(1, 60)) n += a.update(p.t + t0, { x: (p.x + 40) / W, y: (p.y - 20) / H }, W / H).rep ? 1 : 0;
    expect(n).toBe(3);
    expect(a.summary().reps).toBe(3);
  });

  it('ignores jitter while holding still', () => {
    const pts = Array.from({ length: 200 }, (_, i) => ({ x: 96 + Math.sin(i) * 0.6, y: 110 + Math.cos(i * 1.3) * 0.6, t: i * 33 }));
    expect(runPts(pts)).toHaveLength(0);
  });
});

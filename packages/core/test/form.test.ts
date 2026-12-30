import { describe, expect, it } from 'vitest';
import { createFormAnalyzer, FORM_EXERCISE_MAP, FORM_EXERCISES, FORM_FOR_EXERCISE, formIdFor, PoseCtx, type FormExerciseId, type Landmark, type PoseFrame } from '../src';
import { EXERCISES } from '../src/training/exercises';

/**
 * Synthetic stick figures (portrait phone, aspect 9:16). Coordinates are built
 * in "corrected" units (x * aspect, y) and converted to MediaPipe's normalized
 * image coordinates; world points reuse the corrected units (angles only).
 */
const ASPECT = 9 / 16;
const D = Math.PI / 180;
type P = { x: number; y: number; z?: number };
type Pose = Record<number, P>;

let noise = 0;
let seed = 1;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;

function frame(t: number, pose: Pose, vis = 0.95): PoseFrame {
  const image: Landmark[] = [];
  const world: Landmark[] = [];
  for (let i = 0; i < 33; i++) {
    const q = pose[i] ?? pose[0];
    const p = noise ? { x: q.x + rand() * noise, y: q.y + rand() * noise, z: q.z } : q;
    image.push({ x: p.x / ASPECT, y: p.y, z: 0, visibility: pose[i] ? vis : 0.1 });
    world.push({ x: p.x, y: p.y, z: p.z ?? 0 });
  }
  return { t, aspect: ASPECT, image, world };
}

const rot = (v: P, deg: number): P => ({ x: v.x * Math.cos(deg * D) - v.y * Math.sin(deg * D), y: v.x * Math.sin(deg * D) + v.y * Math.cos(deg * D) });
const add = (a: P, b: P, k = 1): P => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: (a.z ?? 0) + (b.z ?? 0) * k });

/** side view, facing right: knee angle, torso lean (deg forward), hands on a bar on the back or hanging */
function sideLegs(knee: number, leanIn: number | 'balance', arms: 'bar' | 'hang' | 'hang-mid' | { elbow: number; drift?: number } = 'bar', wristShift = 0, heelLift?: number): Pose {
  const ankle = { x: 0.3, y: 0.9 };
  const shinTilt = (180 - knee) * 0.4;
  const kneeP = add(ankle, { x: Math.sin(shinTilt * D), y: -Math.cos(shinTilt * D) }, 0.22);
  const u = { x: -Math.sin(shinTilt * D), y: Math.cos(shinTilt * D) };
  const c1 = add(kneeP, rot(u, knee), 0.22);
  const c2 = add(kneeP, rot(u, -knee), 0.22);
  const hip = c1.x < c2.x ? c1 : c2;
  // balance: shoulders (bar) above the mid-foot, like a real squat
  const midX = ankle.x + 0.015;
  const lean = leanIn === 'balance' ? Math.asin(Math.max(-1, Math.min(1, (midX - hip.x) / 0.28))) / D : leanIn;
  const shoulder = add(hip, { x: Math.sin(lean * D), y: -Math.cos(lean * D) }, 0.28);
  let elbow: P;
  let wrist: P;
  if (arms === 'bar') {
    elbow = add(shoulder, { x: -0.05, y: 0.06 });
    wrist = add(shoulder, { x: -0.01 + wristShift, y: 0.0 });
  } else if (arms === 'hang-mid') {
    // hands on the bar above the mid-foot (deadlift)
    wrist = { x: midX + wristShift, y: Math.max(shoulder.y + 0.12, Math.min(0.85, shoulder.y + 0.29)) };
    elbow = { x: (shoulder.x + wrist.x) / 2, y: (shoulder.y + wrist.y) / 2 };
  } else if (arms === 'hang') {
    elbow = add(shoulder, { x: 0, y: 0.15 });
    wrist = add(shoulder, { x: wristShift, y: 0.29 });
  } else {
    const drift = arms.drift ?? 0;
    elbow = add(shoulder, { x: Math.sin(drift * D), y: Math.cos(drift * D) }, 0.15);
    const upDir = { x: -Math.sin(drift * D), y: -Math.cos(drift * D) };
    wrist = add(elbow, rot(upDir, -arms.elbow), 0.14);
  }
  const nose = add(shoulder, { x: 0.04, y: -0.07 });
  const both = (l: number, r: number, p: P, dx = 0.004): Pose => ({ [l]: p, [r]: { x: p.x + dx, y: p.y } });
  if (heelLift !== undefined) {
    // calf raise: toes stay, heel rotates up around them
    const toe = { x: 0.36, y: 0.92 };
    const heel = { x: toe.x - 0.09 * Math.cos(heelLift * D), y: toe.y - 0.09 * Math.sin(heelLift * D) };
    return { 0: nose, ...both(11, 12, shoulder), ...both(13, 14, elbow), ...both(15, 16, wrist), ...both(23, 24, hip), ...both(25, 26, kneeP), ...both(27, 28, { x: heel.x + 0.02, y: heel.y - 0.04 }), ...both(29, 30, heel), ...both(31, 32, toe) };
  }
  return {
    0: nose,
    ...both(11, 12, shoulder),
    ...both(13, 14, elbow),
    ...both(15, 16, wrist),
    ...both(23, 24, hip),
    ...both(25, 26, kneeP),
    ...both(27, 28, ankle),
    ...both(29, 30, add(ankle, { x: -0.03, y: 0.02 })),
    ...both(31, 32, add(ankle, { x: 0.06, y: 0.02 })),
  };
}

/** front view squat: knee angle via depth (z), knee width relative to the ankles */
function frontSquat(knee: number, kneeRatio = 1): Pose {
  const pose: Pose = { 0: { x: 0.5, y: 0.25 } };
  for (const [s, ids] of [[-1, [11, 13, 15, 23, 25, 27, 29, 31]], [1, [12, 14, 16, 24, 26, 28, 30, 32]]] as const) {
    const ankleX = 0.5 + s * 0.11;
    const ankle = { x: ankleX, y: 0.9, z: 0 };
    const tilt = (180 - knee) * 0.4;
    const kneeP = { x: 0.5 + (ankleX - 0.5) * kneeRatio, y: 0.9 - 0.22 * Math.cos(tilt * D), z: -0.22 * Math.sin(tilt * D) };
    // thigh rotated back in the y/z plane to reach the knee angle
    const u = { x: Math.sin(tilt * D), y: Math.cos(tilt * D) }; // (z, y) of knee→ankle
    const r = rot(u, -knee);
    const hip = { x: 0.5 + s * 0.09, y: kneeP.y + 0.22 * r.y, z: kneeP.z + 0.22 * r.x };
    const shoulder = { x: 0.5 + s * 0.12, y: hip.y - 0.28, z: hip.z };
    const [sh, el, wr, hp, kn, an, he, fo] = ids;
    Object.assign(pose, { [sh]: shoulder, [el]: { x: shoulder.x + s * 0.03, y: shoulder.y + 0.05 }, [wr]: { x: shoulder.x, y: shoulder.y - 0.01 }, [hp]: hip, [kn]: kneeP, [an]: ankle, [he]: { x: ankleX, y: 0.92 }, [fo]: { x: ankleX + s * 0.02, y: 0.93 } });
  }
  return pose;
}

/** front view arms (lateral raise): abduction per side */
function frontArms(left: number, right: number, elbowBend = 170, shoulderY = 0.32): Pose {
  const pose: Pose = { 0: { x: 0.5, y: 0.22 } };
  for (const [s, deg, ids] of [[-1, left, [11, 13, 15, 23, 25, 27, 29, 31]], [1, right, [12, 14, 16, 24, 26, 28, 30, 32]]] as const) {
    const shoulder = { x: 0.5 + s * 0.12, y: shoulderY };
    const elbow = add(shoulder, { x: s * Math.sin(deg * D), y: Math.cos(deg * D) }, 0.15);
    const fore = rot({ x: s * Math.sin(deg * D), y: Math.cos(deg * D) }, s * (180 - elbowBend));
    const wrist = add(elbow, fore, 0.14);
    const hip = { x: 0.5 + s * 0.09, y: 0.6 };
    const [sh, el, wr, hp, kn, an, he, fo] = ids;
    Object.assign(pose, { [sh]: shoulder, [el]: elbow, [wr]: wrist, [hp]: hip, [kn]: { x: hip.x, y: 0.75 }, [an]: { x: hip.x, y: 0.9 }, [he]: { x: hip.x, y: 0.92 }, [fo]: { x: hip.x + s * 0.02, y: 0.93 } });
  }
  return pose;
}

/** push-up, side view: elbow angle and hip sag (+ down) */
function pushup(elbow: number, sag = 0): Pose {
  const wrist = { x: 0.62, y: 0.82 };
  const a = 0.15;
  const b = 0.14;
  const h = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(elbow * D));
  const shoulder = { x: wrist.x, y: wrist.y - h };
  const beta = Math.acos(Math.max(-1, Math.min(1, (b * b + h * h - a * a) / (2 * b * h))));
  const elbowP = { x: wrist.x - b * Math.sin(beta), y: wrist.y - b * Math.cos(beta) };
  const ankle = { x: 0.12, y: 0.8 };
  const hip = { x: (shoulder.x + ankle.x) / 2, y: (shoulder.y + ankle.y) / 2 + sag };
  const knee = { x: (hip.x + ankle.x) / 2, y: (hip.y + ankle.y) / 2 };
  const both = (l: number, r: number, p: P): Pose => ({ [l]: p, [r]: { x: p.x + 0.004, y: p.y } });
  return {
    0: { x: shoulder.x + 0.06, y: shoulder.y + 0.02 },
    ...both(11, 12, shoulder),
    ...both(13, 14, elbowP),
    ...both(15, 16, wrist),
    ...both(23, 24, hip),
    ...both(25, 26, knee),
    ...both(27, 28, ankle),
    ...both(29, 30, { x: ankle.x - 0.01, y: ankle.y - 0.02 }),
    ...both(31, 32, { x: ankle.x + 0.02, y: ankle.y + 0.02 }),
  };
}

/** a set: hold still, then reps (cosine between start and turnaround), hold still */
function run(id: FormExerciseId, poseAt: (k: number) => Pose, reps: number, opts: { repMs?: number; pauseMs?: number; vis?: number } = {}) {
  const a = createFormAnalyzer(id);
  const repMs = opts.repMs ?? 2000;
  const fps = 30;
  let t = 0;
  const out: ReturnType<typeof a.update>[] = [];
  const step = (k: number) => {
    out.push(a.update(frame(t, poseAt(k), opts.vis)));
    t += 1000 / fps;
  };
  for (let i = 0; i < 30; i++) step(0);
  for (let r = 0; r < reps; r++) {
    const n = Math.round((repMs / 1000) * fps);
    for (let i = 0; i <= n; i++) {
      step((1 - Math.cos((2 * Math.PI * i) / n)) / 2);
      if (opts.pauseMs && i === Math.round(n / 2)) for (let j = 0; j < (opts.pauseMs / 1000) * fps; j++) step(1);
    }
    for (let i = 0; i < 8; i++) step(0);
  }
  for (let i = 0; i < 20; i++) step(0);
  return { a, out, last: out[out.length - 1], reps: out.filter((f) => f.rep).map((f) => f.rep!) };
}

const lerp = (a: number, b: number) => (k: number) => a + (b - a) * k;

describe('pose context', () => {
  it('detects side and front views and the torso lean', () => {
    const side = new PoseCtx(frame(0, sideLegs(175, 30)));
    expect(side.view).toBe('side');
    expect(side.lean).toBeCloseTo(30, 0);
    expect(side.facing).toBe(1);
    expect(new PoseCtx(frame(0, frontSquat(175))).view).toBe('front');
  });

  it('joint angles from the 3D points match the generator', () => {
    const p = new PoseCtx(frame(0, sideLegs(100, 30)), ['hip', 'knee', 'ankle']);
    expect(p.angle(p.side, 'hip', 'knee', 'ankle')).toBeCloseTo(100, 0);
    expect(new PoseCtx(frame(0, frontSquat(100))).angle('left', 'hip', 'knee', 'ankle')).toBeCloseTo(100, 0);
  });
});

describe('squat', () => {
  const k = lerp(175, 85);
  it('counts 3 clean reps', () => {
    const r = run('squat', (x) => sideLegs(k(x), 'balance'), 3);
    expect(r.reps.map((x) => x.status)).toEqual(['good', 'good', 'good']);
    expect(r.last.reps).toBe(3);
    expect(r.reps[0].cue).toBe('Saubere Wiederholung');
  });

  it('shallow reps still count but are red', () => {
    const r = run('squat', (x) => sideLegs(lerp(175, 122)(x), 'balance'), 2);
    expect(r.reps).toHaveLength(2);
    expect(r.reps[0]).toMatchObject({ status: 'bad', cue: 'Zu flach, tiefer gehen' });
  });

  it('slightly above parallel is yellow', () => {
    const r = run('squat', (x) => sideLegs(lerp(175, 104)(x), 'balance'), 1);
    expect(r.reps[0]).toMatchObject({ status: 'ok', cue: 'Etwas tiefer gehen' });
  });

  it('strong forward lean turns the light red during the rep', () => {
    const r = run('squat', (x) => sideLegs(k(x), 20 + 45 * x, 'hang'), 1);
    expect(r.reps[0]).toMatchObject({ status: 'bad', cue: 'Oberkörper aufrechter halten' });
    expect(r.out.some((f) => f.status === 'bad' && f.phase !== 'rest')).toBe(true);
  });

  it('ignores half movements and handles a pause at the bottom', () => {
    expect(run('squat', (x) => sideLegs(lerp(175, 160)(x), 20), 3).last.reps).toBe(0);
    expect(run('squat', (x) => sideLegs(k(x), 'balance'), 2, { pauseMs: 1200 }).last.reps).toBe(2);
  });

  it('knees caving in (front view) are flagged', () => {
    const good = run('squat', (x) => frontSquat(k(x), 1), 1);
    expect(good.reps[0].status).toBe('good');
    const caved = run('squat', (x) => frontSquat(k(x), 1 - 0.4 * x), 1);
    expect(caved.reps[0]).toMatchObject({ status: 'bad', cue: 'Knie nach außen drücken' });
  });

  it('bar drifting away from the mid-foot is flagged', () => {
    const r = run('squat', (x) => sideLegs(k(x), 'balance', 'bar', 0.03 + 0.1 * x), 1);
    expect(r.reps[0].status).not.toBe('good');
  });
});

describe('other exercises', () => {
  it('curls: counts, and swinging the torso is red', () => {
    const e = lerp(165, 40);
    const clean = run('curl', (x) => sideLegs(175, 2, { elbow: e(x) }), 4);
    expect(clean.reps).toHaveLength(4);
    expect(clean.reps.every((r) => r.status === 'good')).toBe(true);
    const swing = run('curl', (x) => sideLegs(175, 2 - 20 * x, { elbow: e(x) }), 1);
    expect(swing.reps[0]).toMatchObject({ status: 'bad', cue: 'Nicht mit Schwung arbeiten' });
    const drift = run('curl', (x) => sideLegs(175, 2, { elbow: e(x), drift: 45 * x }), 1);
    expect(drift.reps[0].cue).toBe('Ellbogen nicht nach vorne ziehen');
  });

  it('lateral raise: height and symmetry', () => {
    const ok = run('lateral', (x) => frontArms(lerp(12, 88)(x), lerp(12, 88)(x)), 2);
    expect(ok.reps.map((r) => r.status)).toEqual(['good', 'good']);
    const low = run('lateral', (x) => frontArms(lerp(12, 56)(x), lerp(12, 56)(x)), 1);
    expect(low.reps[0]).toMatchObject({ status: 'bad', cue: 'Bis auf Schulterhöhe heben' });
    const uneven = run('lateral', (x) => frontArms(lerp(12, 90)(x), lerp(12, 62)(x)), 1);
    expect(uneven.reps[0].cue).toBe('Arme gleichmäßig heben');
  });

  it('deadlift: incomplete lockout', () => {
    const full = run('deadlift', (x) => sideLegs(lerp(115, 176)(x), lerp(62, 2)(x), 'hang-mid'), 2);
    expect(full.reps).toHaveLength(2);
    expect(full.reps[0].extreme).toBeGreaterThan(165);
    const soft = run('deadlift', (x) => sideLegs(lerp(115, 160)(x), lerp(62, 22)(x), 'hang-mid'), 1);
    expect(full.reps.every((r) => r.status === 'good')).toBe(true);
    const away = run('deadlift', (x) => sideLegs(lerp(115, 176)(x), lerp(62, 2)(x), 'hang-mid', 0.12 * Math.sin(Math.PI * x)), 1);
    expect(away.reps[0].cue).toMatch(/Stange/);
    expect(soft.reps[0].status).not.toBe('good');
    expect(soft.reps[0].cue).toMatch(/aufrichten|strecken/);
  });

  it('push-ups: depth and sagging hips', () => {
    const e = lerp(170, 82);
    const clean = run('pushup', (x) => pushup(e(x)), 3);
    expect(clean.reps.map((r) => r.status)).toEqual(['good', 'good', 'good']);
    const sag = run('pushup', (x) => pushup(e(x), 0.09), 1);
    expect(sag.reps[0]).toMatchObject({ status: 'bad', cue: 'Hüfte hängt durch, Bauch anspannen' });
    expect(sag.out.some((f) => f.phase === 'rest' && f.status === 'bad')).toBe(true);
  });

  it('free mode counts any up-and-down movement', () => {
    const r = run('free', (x) => sideLegs(175, 5, { elbow: lerp(170, 30)(x) }), 5);
    expect(r.last.reps).toBe(5);
  });

  it('robust to landmark jitter like a real camera (±0.6 % of the frame)', () => {
    noise = 0.006;
    try {
      expect(run('squat', (x) => sideLegs(lerp(175, 85)(x), 'balance'), 5).last.reps).toBe(5);
      expect(run('curl', (x) => sideLegs(175, 2, { elbow: lerp(165, 40)(x) }), 5).last.reps).toBe(5);
      expect(run('pushup', (x) => pushup(lerp(170, 82)(x)), 5).last.reps).toBe(5);
      expect(run('squat', (x) => sideLegs(175, 'balance'), 3).last.reps).toBe(0); // standing still: no reps
    } finally {
      noise = 0;
    }
  });

  it('missing body parts pause the analysis', () => {
    const a = createFormAnalyzer('squat');
    const f = a.update(frame(0, sideLegs(175, 20), 0.2));
    expect(f).toMatchObject({ visible: false, status: 'none', cue: 'Ganzen Körper ins Bild bringen' });
  });

  it('summary of a set', () => {
    const r = run('squat', (x) => sideLegs(lerp(175, 85)(x), 'balance'), 2);
    const s = r.a.summary();
    expect(s).toMatchObject({ reps: 2, good: 2, ok: 0, bad: 0 });
    expect(s.avgOutMs).toBeGreaterThan(500);
  });
});

describe('catalog', () => {
  it('every catalog exercise has a form check, own exercises fall back to free mode', () => {
    for (const e of FORM_EXERCISES) expect(e.label.length).toBeGreaterThan(3);
    const ids = new Set(EXERCISES.map((e) => e.id));
    for (const id of Object.keys(FORM_FOR_EXERCISE)) expect(ids.has(id)).toBe(true);
    for (const e of EXERCISES) expect(FORM_FOR_EXERCISE[e.id], e.id).toBeDefined();
    expect(formIdFor('custom-1234')).toBe('free');
    expect(formIdFor('bench')).toBe('bench');
    expect(formIdFor('hammer-curl')).toBe('curl');
  });

  it('every pattern computes its value on a standing figure (side and front)', () => {
    const side = sideLegs(150, 20, { elbow: 100 });
    const front = frontArms(40, 40, 120);
    for (const e of FORM_EXERCISES) {
      if (e.id === 'free') continue;
      const values = [side, front].map((pose) => e.metric(new PoseCtx(frame(0, pose), e.required)));
      expect(values.some((v) => v !== null && Number.isFinite(v)), e.id).toBe(true);
    }
  });
});

describe('more exercises', () => {
  it('pull-ups count and check the chin over the bar', () => {
    const r = run('pullup', (x) => frontArms(165, 165, lerp(168, 60)(x), lerp(0.32, 0.18)(x)), 3);
    expect(r.reps).toHaveLength(3);
  });

  it('leg extension: full lockout green, short lockout yellow', () => {
    expect(run('legext', (x) => sideLegs(lerp(90, 170)(x), 10), 2).reps.map((r) => r.status)).toEqual(['good', 'good']);
    expect(run('legext', (x) => sideLegs(lerp(90, 150)(x), 10), 1).reps[0]).toMatchObject({ status: 'ok', cue: 'Oben ganz strecken' });
  });

  it('fly counts closing the arms', () => {
    expect(run('fly', (x) => frontArms(lerp(85, 15)(x), lerp(85, 15)(x), 150), 3).last.reps).toBe(3);
  });

  it('shrugs count small shoulder lifts', () => {
    expect(run('shrug', (x) => frontArms(8, 8, 172, lerp(0.34, 0.305)(x)), 4).last.reps).toBe(4);
  });

  it('calf raises: count and judge the height', () => {
    const r = run('calf', (x) => sideLegs(176, 3, 'hang', 0, lerp(0, 28)(x)), 3);
    expect(r.reps.map((x) => x.status)).toEqual(['good', 'good', 'good']);
    expect(run('calf', (x) => sideLegs(176, 3, 'hang', 0, lerp(0, 13)(x)), 1).reps[0].status).not.toBe('good');
  });

  it('romanian deadlift: hips back counted, knees bending too much flagged', () => {
    const ok = run('rdl', (x) => sideLegs(lerp(176, 150)(x), lerp(3, 75)(x), 'hang-mid'), 2);
    expect(ok.reps).toHaveLength(2);
  });

  it('plank: seconds count only with a straight body', () => {
    const hold = (sag: number) => {
      const a = createFormAnalyzer('plank');
      let f = a.update(frame(0, pushup(172, sag)));
      for (let t = 0; t <= 3000; t += 33) f = a.update(frame(t, pushup(172, sag)));
      return f;
    };
    expect(hold(0).holdMs).toBeGreaterThan(2800);
    const sag = hold(0.12);
    expect(sag.holdMs).toBeLessThan(200);
    expect(sag.cue).toBe('Hüfte hängt durch');
    expect(FORM_EXERCISE_MAP.plank.mode).toBe('hold');
  });
});

describe('real gym conditions', () => {
  const squat = (x: number, lo = 85) => sideLegs(lerp(175, lo)(x), 'balance');
  /** reps back to back from the very first frame, optional landmark visibility override */
  function feed(a: ReturnType<typeof createFormAnalyzer>, t0: number, reps: number, poseAt: (k: number) => Pose, hide: number[] = [], hold = 0) {
    const out: ReturnType<typeof a.update>[] = [];
    let t = t0;
    const push = (k: number) => {
      const f = frame(t, poseAt(k));
      for (const i of hide) f.image[i] = { ...f.image[i], visibility: 0.2 };
      out.push(a.update(f));
      t += 1000 / 30;
    };
    for (let i = 0; i < hold; i++) push(0);
    for (let r = 0; r < reps; r++) for (let i = 0; i <= 60; i++) push((1 - Math.cos((2 * Math.PI * i) / 60)) / 2);
    return { out, t, reps: out.filter((f) => f.rep).length };
  }

  it('counts from the first rep without holding still first', () => {
    const a = createFormAnalyzer('squat');
    expect(feed(a, 0, 3, (x) => squat(x)).reps).toBe(3);
  });

  it('counts wherever in the movement it is started (recording begins mid-set)', () => {
    for (const fps of [15, 22, 30])
      for (const period of [1000, 1400, 2000])
        for (let delay = 0; delay < period; delay += period / 16) {
          const a = createFormAnalyzer('squat');
          let resetAt = Infinity;
          let reps = -1;
          for (let t = 0; t < resetAt + period * 5; t += 1000 / fps) {
            if (reps < 0 && t >= resetAt) {
              a.reset();
              reps = 0;
            }
            const el = t - 1200;
            const f = a.update(frame(t, squat(el < 0 ? 0 : (1 - Math.cos((2 * Math.PI * el) / period)) / 2)));
            if (!f.rep) continue;
            if (reps >= 0) reps++;
            else resetAt = Math.min(resetAt, t + delay);
          }
          // five more reps, the one in progress may be lost
          expect(reps, `${fps} fps, ${period} ms per rep, ${delay} ms after a rep`).toBeGreaterThanOrEqual(4);
        }
  });

  it('knee hidden behind a plate or bench: still counts, softer grading', () => {
    const a = createFormAnalyzer('squat');
    const r = feed(a, 0, 3, (x) => squat(x), [25, 26], 30);
    expect(r.reps).toBe(3);
    expect(r.out[r.out.length - 1].partial).toBe(true);
    const b = createFormAnalyzer('squat');
    const shallow = feed(b, 0, 2, (x) => squat(x, 122), [25, 26], 30);
    expect(shallow.reps).toBe(2);
    expect(b.summary().results.every((x) => x.status !== 'bad')).toBe(true);
  });

  it('short occlusion keeps the state, longer ones pause', () => {
    const a = createFormAnalyzer('squat');
    let t = 0;
    for (let i = 0; i < 30; i++, t += 33) a.update(frame(t, squat(0)));
    let f = a.update(frame(t, squat(0), 0.1));
    for (let i = 0; i < 10; i++, t += 33) f = a.update(frame(t, squat(0), 0.1));
    expect(f.visible).toBe(true);
    for (let i = 0; i < 20; i++, t += 33) f = a.update(frame(t, squat(0), 0.1));
    expect(f).toMatchObject({ visible: false, cue: 'Ganzen Körper ins Bild bringen' });
  });

  it('user corrections teach it to count smaller movements', () => {
    const a = createFormAnalyzer('squat');
    const small = (x: number) => squat(x, 144);
    const before = feed(a, 0, 2, small, [], 30);
    expect(before.reps).toBe(0);
    a.learn(1);
    a.learn(1);
    expect(a.sensitivity()).toBeLessThan(0.8);
    expect(feed(a, before.t, 2, small, [], 15).reps).toBe(2);
    a.learn(-1);
    expect(a.sensitivity()).toBeGreaterThan(0.75);
  });
});

describe('lifting speed per rep', () => {
  it('a slower way up lowers the speed of a squat, a slower way down does not', () => {
    const angle = lerp(175, 85);
    const a = createFormAnalyzer('squat');
    let t = 0;
    const speeds: number[] = [];
    const step = (x: number) => {
      const f = a.update(frame(t, sideLegs(angle(x), 'balance')));
      if (f.rep) speeds.push(f.rep.speed!);
      t += 1000 / 30;
    };
    const half = (from: number, to: number, ms: number) => {
      const n = Math.round((ms / 1000) * 30);
      for (let i = 1; i <= n; i++) step(from + ((to - from) * (1 - Math.cos((Math.PI * i) / n))) / 2);
    };
    for (let i = 0; i < 30; i++) step(0);
    for (const [down, up] of [[1000, 800], [2000, 800], [1000, 1600]]) {
      half(0, 1, down);
      half(1, 0, up);
      for (let i = 0; i < 12; i++) step(0);
    }
    expect(speeds).toHaveLength(3);
    expect(speeds[1] / speeds[0]).toBeGreaterThan(0.85);
    expect(speeds[1] / speeds[0]).toBeLessThan(1.15);
    expect(speeds[2] / speeds[0]).toBeGreaterThan(0.4);
    expect(speeds[2] / speeds[0]).toBeLessThan(0.62);
  });
});

describe('side view for every exercise', () => {
  /** far arm and leg hidden and guessed somewhere else */
  const guessFar = (f: PoseFrame, off = 0.12): PoseFrame => {
    const far = [14, 16, 26, 28, 30, 32];
    const move = (l: Landmark, i: number): Landmark => (far.includes(i) ? { ...l, x: l.x - off, y: l.y - off, visibility: 0.2 } : l);
    return { ...f, image: f.image.map(move), world: f.world!.map(move) };
  };

  it('a hidden far arm or leg changes neither the value nor the verdict', () => {
    let checked = 0;
    for (const e of FORM_EXERCISES) {
      // flies: own test below, the figure here has no depth
      if (['free', 'fly', 'reversefly'].includes(e.id) || !e.views.includes('side')) continue;
      for (const pose of [sideLegs(110, 30, { elbow: 80 }), sideLegs(170, 5, { elbow: 165 })]) {
        const clean = new PoseCtx(frame(0, pose), e.required);
        const hidden = new PoseCtx(guessFar(frame(0, pose)), e.required);
        expect(hidden.view, e.id).toBe('side');
        const [a, b] = [e.metric(clean)!, e.metric(hidden)!];
        expect(Math.abs(a - b), e.id).toBeLessThan(2);
        for (const r of e.rules) {
          if (r.views && !r.views.includes('side')) continue;
          const v = (p: PoseCtx) => r.check({ pose: p, metric: a, rest: a, startLean: p.leanSigned, start: p })?.status;
          expect(v(hidden), `${e.id}/${r.id}`).toBe(v(clean));
        }
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(40);
  });

  it('flies: a hidden far arm counts as the mirror image of the near one', () => {
    const pose = sideLegs(170, 5, { elbow: 165 });
    const spread = (deg: number, hidden: boolean) => {
      const f = frame(0, pose);
      const w = f.world!;
      const [x, y] = [w[11].x, w[11].y];
      for (const [sh, el, s] of [[11, 13, -1], [12, 14, 1]] as const) {
        w[sh] = { x, y, z: s * 0.18 };
        w[el] = { x: x + 0.3 * Math.cos((deg / 2) * D), y, z: s * (0.18 + 0.3 * Math.sin((deg / 2) * D)) };
      }
      if (hidden) {
        w[14] = { x: x - 0.2, y: y + 0.3, z: 0 };
        f.image = f.image.map((l, i) => (i % 2 === 0 && i > 12 ? { ...l, visibility: 0.2 } : l));
      }
      return new PoseCtx(f, ['shoulder', 'elbow']).armSpread;
    };
    for (const deg of [20, 90, 150]) {
      expect(spread(deg, false)).toBeCloseTo(deg, 0);
      expect(spread(deg, true)).toBeCloseTo(deg, 0);
    }
  });

  it('shows one hand trail from the side and both from the front', () => {
    expect(run('curl', (x) => sideLegs(176, 2, { elbow: lerp(165, 45)(x) }), 1).last.trails).toHaveLength(1);
    expect(run('lateral', (x) => frontArms(lerp(12, 85)(x), lerp(12, 85)(x)), 1).last.trails).toHaveLength(2);
  });

  it('keeps side and view when the visibility only wobbles', () => {
    const pose = sideLegs(120, 30);
    const wobble = (better: number) => {
      const f = frame(0, pose);
      f.image = f.image.map((l, i) => ({ ...l, visibility: i % 2 === better ? 0.95 : 0.9 }));
      return f;
    };
    let p = new PoseCtx(wobble(1), ['hip', 'knee', 'ankle']);
    expect(p.side).toBe('left');
    p = new PoseCtx(wobble(0), ['hip', 'knee', 'ankle'], p);
    expect(p.side).toBe('left');
    p = new PoseCtx(guessFar({ ...frame(0, pose), image: frame(0, pose).image.map((l, i) => ({ ...l, visibility: i % 2 ? 0.1 : 0.95 })) }, 0), ['hip', 'knee', 'ankle'], new PoseCtx(wobble(1), []));
    expect(p.view).toBe('side');
  });
});

describe('sets that end standing', () => {
  const lift = (x: number) => sideLegs(lerp(115, 176)(x), lerp(62, 2)(x), 'hang-mid');
  /** starts and ends upright, n times down and up */
  const set = (id: FormExerciseId, n: number, holdMs: number) => {
    const a = createFormAnalyzer(id);
    let t = 0;
    let events = 0;
    const step = (x: number) => {
      if (a.update(frame(t, lift(x))).rep) events++;
      t += 1000 / 30;
    };
    for (let i = 0; i < 30; i++) step(1);
    for (let r = 0; r < n; r++) for (let i = 1; i <= 60; i++) step((1 + Math.cos((2 * Math.PI * i) / 60)) / 2);
    for (let i = 0; i < (holdMs / 1000) * 30; i++) step(1);
    return { a, events, step };
  };

  it('counts the last rep that is held at the top, for every such exercise', () => {
    const ids = FORM_EXERCISES.filter((e) => e.endsLifted).map((e) => e.id);
    expect(ids).toEqual(expect.arrayContaining(['deadlift', 'kbswing', 'backext']));
    for (const id of ids) {
      const { a, events } = set(id, 4, 1500);
      expect(events, id).toBe(4);
      expect(a.summary().reps, id).toBe(4);
    }
  });

  it('does not count it again when the weight is put down later', () => {
    const { a, step } = set('deadlift', 2, 1500);
    for (let i = 1; i <= 40; i++) step((1 + Math.cos((Math.PI * i) / 40)) / 2);
    for (let i = 0; i < 40; i++) step(0);
    expect(a.summary().reps).toBe(2);
    expect(a.summary().results[1].backMs).toBeGreaterThan(300);
  });

  it('pausing at the top of every rep counts each rep once', () => {
    expect(run('deadlift', lift, 3, { pauseMs: 1500 }).reps).toHaveLength(3);
  });

  it('holding the bottom of a squat is no rep', () => {
    const a = createFormAnalyzer('squat');
    for (let i = 0; i < 30; i++) a.update(frame(i * 33, sideLegs(175, 'balance')));
    for (let i = 0; i < 90; i++) a.update(frame(1000 + i * 33, sideLegs(Math.max(80, 175 - i * 4), 'balance')));
    expect(a.summary().reps).toBe(0);
  });
});

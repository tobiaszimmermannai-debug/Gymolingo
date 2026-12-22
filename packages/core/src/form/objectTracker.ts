/**
 * Free mode: follow any object the user taps on (barbell end, plate, dumbbell,
 * kettlebell) and count reps from its movement. No ML model needed.
 *
 * Tracking: normalized cross-correlation (NCC) of a small grayscale template in
 * a search window around the predicted position, coarse-to-fine, with slow
 * template updates (rotation, light) and re-acquisition in a wider window when
 * the object is lost.
 *
 * Grading: the app cannot know the "right" path of an unknown exercise, so each
 * rep is compared with the first reps of the set: same range of motion, same
 * path, and how much slower it got (fatigue / velocity loss).
 */
import type { FormStatus } from './exercises';
import { liftSpeed, type TrailPoint } from './analyzer';

export interface GrayFrame {
  data: Float32Array;
  width: number;
  height: number;
}

/** RGBA pixels → grayscale (luma) */
export function toGray(rgba: Uint8ClampedArray, width: number, height: number): GrayFrame {
  const data = new Float32Array(width * height);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) data[i] = 0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2];
  return { data, width, height };
}

export interface TrackResult {
  /** centre in pixels of the analysed frame */
  x: number;
  y: number;
  /** match quality 0..1 */
  score: number;
  lost: boolean;
}

export class ObjectTracker {
  readonly size: number;
  private readonly radius: number;
  private tpl = new Float32Array(0);
  private tplNorm = 0;
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private misses = 0;
  active = false;

  constructor(opts: { patch?: number; search?: number } = {}) {
    this.size = opts.patch ?? 21;
    this.radius = opts.search ?? 18;
  }

  private patch(f: GrayFrame, cx: number, cy: number, out: Float32Array): boolean {
    const h = this.size >> 1;
    if (cx - h < 0 || cy - h < 0 || cx + h >= f.width || cy + h >= f.height) return false;
    let k = 0;
    for (let y = cy - h; y <= cy + h; y++) for (let x = cx - h; x <= cx + h; x++) out[k++] = f.data[y * f.width + x];
    return true;
  }

  private setTemplate(p: Float32Array) {
    let mean = 0;
    for (const v of p) mean += v;
    mean /= p.length;
    let n = 0;
    this.tpl = new Float32Array(p.length);
    for (let i = 0; i < p.length; i++) {
      this.tpl[i] = p[i] - mean;
      n += this.tpl[i] * this.tpl[i];
    }
    this.tplNorm = Math.sqrt(n);
  }

  /** start at a tap; snaps to the most textured spot nearby (flat areas cannot be tracked) */
  start(f: GrayFrame, x: number, y: number): boolean {
    const buf = new Float32Array(this.size * this.size);
    let best = -1;
    let bx = Math.round(x);
    let by = Math.round(y);
    for (let dy = -6; dy <= 6; dy += 2)
      for (let dx = -6; dx <= 6; dx += 2) {
        if (!this.patch(f, Math.round(x) + dx, Math.round(y) + dy, buf)) continue;
        let m = 0;
        for (const v of buf) m += v;
        m /= buf.length;
        let varSum = 0;
        for (const v of buf) varSum += (v - m) * (v - m);
        const score = varSum - (dx * dx + dy * dy) * 2; // prefer close to the tap
        if (score > best) {
          best = score;
          bx = Math.round(x) + dx;
          by = Math.round(y) + dy;
        }
      }
    if (best <= 0 || !this.patch(f, bx, by, buf)) return (this.active = false);
    if (best / buf.length < 25) return (this.active = false); // std < 5 grey levels: nothing to follow
    this.setTemplate(buf);
    this.x = bx;
    this.y = by;
    this.vx = this.vy = 0;
    this.misses = 0;
    return (this.active = true);
  }

  private ncc(f: GrayFrame, cx: number, cy: number): number {
    const h = this.size >> 1;
    if (cx - h < 0 || cy - h < 0 || cx + h >= f.width || cy + h >= f.height) return -1;
    let sum = 0;
    let sum2 = 0;
    let cross = 0;
    let k = 0;
    for (let y = cy - h; y <= cy + h; y++) {
      const row = y * f.width;
      for (let x = cx - h; x <= cx + h; x++) {
        const v = f.data[row + x];
        sum += v;
        sum2 += v * v;
        cross += v * this.tpl[k++];
      }
    }
    const n = this.tpl.length;
    const varI = sum2 - (sum * sum) / n;
    if (varI <= 1e-6 || this.tplNorm <= 1e-6) return -1;
    // template is mean-free, so Σ(I-Ī)·T = Σ I·T
    return cross / (Math.sqrt(varI) * this.tplNorm);
  }

  update(f: GrayFrame): TrackResult | null {
    if (!this.active) return null;
    const lost = this.misses > 8;
    const r = lost ? this.radius * 2 : this.radius;
    const px = Math.round(this.x + (lost ? 0 : this.vx));
    const py = Math.round(this.y + (lost ? 0 : this.vy));
    // coarse grid, then refine around the best hit
    let best = -2;
    let bx = px;
    let by = py;
    const step = lost ? 3 : 2;
    for (let dy = -r; dy <= r; dy += step)
      for (let dx = -r; dx <= r; dx += step) {
        const s = this.ncc(f, px + dx, py + dy);
        if (s > best) {
          best = s;
          bx = px + dx;
          by = py + dy;
        }
      }
    const cx = bx;
    const cy = by;
    for (let dy = -step; dy <= step; dy++)
      for (let dx = -step; dx <= step; dx++) {
        const s = this.ncc(f, cx + dx, cy + dy);
        if (s > best) {
          best = s;
          bx = cx + dx;
          by = cy + dy;
        }
      }
    if (best < 0.5) {
      this.misses++;
      return { x: this.x, y: this.y, score: Math.max(0, best), lost: this.misses > 8 };
    }
    this.vx = 0.6 * (bx - this.x) + 0.4 * this.vx;
    this.vy = 0.6 * (by - this.y) + 0.4 * this.vy;
    this.x = bx;
    this.y = by;
    this.misses = 0;
    // slowly adapt to rotation and light when the match is good
    if (best > 0.85) {
      const buf = new Float32Array(this.size * this.size);
      if (this.patch(f, bx, by, buf)) {
        const mixed = new Float32Array(buf.length);
        let mean = 0;
        for (const v of buf) mean += v;
        mean /= buf.length;
        for (let i = 0; i < buf.length; i++) mixed[i] = 0.9 * this.tpl[i] + 0.1 * (buf[i] - mean);
        this.setTemplate(mixed);
      }
    }
    return { x: bx, y: by, score: best, lost: false };
  }

  /** current centre of the followed patch (pixels) */
  get position(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  stop() {
    this.active = false;
  }
}

// ---------------------------------------------------------------- reps from the object path

export interface ObjectRep {
  index: number;
  status: FormStatus;
  cue: string;
  /** range of motion in % of the frame height */
  rom: number;
  durationMs: number;
  t: number;
  /** average speed of the way up (% of the frame height per second) */
  speed?: number | null;
}

export interface ObjectFeedback {
  reps: number;
  status: FormStatus | 'none';
  cue: string | null;
  rep: ObjectRep | null;
  lastRep: ObjectRep | null;
  ready: boolean;
  /** path of the current or last rep (normalized image coordinates) */
  trail: TrailPoint[];
}

const SEV: Record<FormStatus, number> = { good: 0, ok: 1, bad: 2 };

/**
 * Counts reps from a tracked point (normalized 0..1, aspect = width / height).
 * The axis that moves most (usually vertical) drives the count.
 */
export function createObjectAnalyzer(minRomPct = 6) {
  let ema: { x: number; y: number } | null = null;
  let axis: 'x' | 'y' = 'y';
  let rest: number | null = null;
  let stableSince: number | null = null;
  let bandMin = 0;
  let bandMax = 0;
  let phase: 'rest' | 'out' | 'back' = 'rest';
  let dir = 0;
  let lockedDir = 0;
  let extreme = 0;
  let repStart = 0;
  let path: TrailPoint[] = [];
  let track: { t: number; d: number }[] = [];
  let lastPath: TrailPoint[] = [];
  const reps: ObjectRep[] = [];
  let reference: { rom: number; durationMs: number; path: TrailPoint[]; wander: number } | null = null;
  let aspectNow = 1;
  let lastRepAt = -Infinity;
  const hist: { t: number; x: number; y: number }[] = [];

  const value = (p: { x: number; y: number }) => (axis === 'y' ? p.y : p.x) * 100;

  /** moving without a pause: the last turning point serves as start position (counting works from either end) */
  function inferRest(v: number) {
    const vs = hist.map(value);
    const turned = (i: number) => i > 1 && Math.abs(vs[i] - vs[0]) > 1 && Math.abs(v - vs[i]) >= minRomPct;
    const hi = vs.indexOf(Math.max(...vs));
    const lo = vs.indexOf(Math.min(...vs));
    const last = Math.max(turned(hi) ? hi : -1, turned(lo) ? lo : -1);
    if (last > 0) rest = vs[last];
  }

  /** resample a path to n points along its length (for shape comparison) */
  function resample(pts: TrailPoint[], n = 16): TrailPoint[] {
    if (pts.length < 2) return pts;
    const d = [0];
    for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = d[d.length - 1] || 1;
    const out: TrailPoint[] = [];
    let j = 0;
    for (let k = 0; k < n; k++) {
      const target = (total * k) / (n - 1);
      while (j < d.length - 2 && d[j + 1] < target) j++;
      const f = (target - d[j]) / (d[j + 1] - d[j] || 1);
      out.push({ x: pts[j].x + (pts[j + 1].x - pts[j].x) * f, y: pts[j].y + (pts[j + 1].y - pts[j].y) * f });
    }
    return out;
  }

  /** sideways wander: range of the off-axis coordinate (aspect corrected, same units as rom) */
  function wanderOf(p: TrailPoint[]) {
    if (!p.length) return 0;
    const off = p.map((q) => (axis === 'y' ? q.x * aspectNow : q.y) * 100);
    return Math.max(...off) - Math.min(...off);
  }

  function grade(rom: number, durationMs: number, p: TrailPoint[]): { status: FormStatus; cue: string } {
    if (!reference) return { status: 'good', cue: 'Saubere Wiederholung' };
    const checks: { status: FormStatus; cue: string }[] = [];
    const romRatio = rom / reference.rom;
    if (romRatio < 0.7) checks.push({ status: 'bad', cue: 'Bewegung zu kurz' });
    else if (romRatio < 0.85) checks.push({ status: 'ok', cue: 'Volle Bewegung ausführen' });
    // path shape compared with the reference (translation removed), relative to the range of motion
    const a = resample(p);
    const b = resample(reference.path);
    if (a.length === b.length && a.length > 2) {
      const ca = { x: a.reduce((s, q) => s + q.x, 0) / a.length, y: a.reduce((s, q) => s + q.y, 0) / a.length };
      const cb = { x: b.reduce((s, q) => s + q.x, 0) / b.length, y: b.reduce((s, q) => s + q.y, 0) / b.length };
      const dev = a.reduce((s, q, i) => s + Math.hypot(q.x - ca.x - (b[i].x - cb.x), q.y - ca.y - (b[i].y - cb.y)), 0) / a.length;
      const rel = (dev * 100) / Math.max(1, reference.rom);
      const extra = (wanderOf(p) - reference.wander) / Math.max(1, reference.rom);
      if (rel > 0.3 || extra > 0.35) checks.push({ status: 'bad', cue: 'Bahn deutlich anders, sauber führen' });
      else if (rel > 0.17 || extra > 0.18) checks.push({ status: 'ok', cue: 'Bahn gerader führen' });
    }
    // clearly slower than the first reps (robust against uneven frame rates)
    if (durationMs > reference.durationMs * 1.5 && durationMs - reference.durationMs > 350) checks.push({ status: 'ok', cue: 'Tempo sinkt, Kraft lässt nach' });
    return checks.reduce((w, c) => (SEV[c.status] > SEV[w.status] ? c : w), { status: 'good' as FormStatus, cue: 'Saubere Wiederholung' });
  }

  function update(t: number, point: { x: number; y: number } | null, aspect: number): ObjectFeedback {
    const out = (status: FormStatus | 'none', cue: string | null, rep: ObjectRep | null = null): ObjectFeedback => ({
      reps: reps.length,
      status,
      cue,
      rep,
      lastRep: reps[reps.length - 1] ?? null,
      ready: rest !== null,
      trail: phase === 'rest' ? lastPath : path,
    });
    if (!point) {
      stableSince = null;
      return out('none', 'Objekt verloren, neu antippen');
    }
    // aspect-corrected so x and y are comparable
    aspectNow = aspect;
    const p = { x: point.x * aspect, y: point.y };
    ema = ema ? { x: ema.x + 0.4 * (p.x - ema.x), y: ema.y + 0.4 * (p.y - ema.y) } : p;
    hist.push({ t, x: ema.x, y: ema.y });
    while (hist.length && t - hist[0].t > 4000) hist.shift();

    // pick the moving axis while nothing is counted yet
    if (!reps.length && phase === 'rest' && hist.length > 10) {
      const range = (k: 'x' | 'y') => Math.max(...hist.map((h) => h[k])) - Math.min(...hist.map((h) => h[k]));
      const best = range('x') > 1.3 * range('y') ? 'x' : 'y';
      if (best !== axis) {
        axis = best;
        rest = null;
        stableSince = null;
      }
    }
    const v = value(ema);
    if (stableSince === null || Math.max(bandMax, v) - Math.min(bandMin, v) > 1.2) {
      stableSince = t;
      bandMin = bandMax = v;
    } else {
      bandMin = Math.min(bandMin, v);
      bandMax = Math.max(bandMax, v);
    }
    const stable = stableSince !== null && t - stableSince >= 350;
    const raw = { x: point.x, y: point.y };
    let completed: ObjectRep | null = null;

    if (phase === 'rest') {
      if (stable) rest = (bandMin + bandMax) / 2;
      // after a rep: the counting point lies before the real turnaround, follow the object back to its true rest
      else if (rest !== null && lockedDir && lockedDir * (v - rest) < 0) rest = v;
      else if (rest === null) inferRest(v);
      if (rest !== null) {
        const d = lockedDir || Math.sign(v - rest) || 1;
        if (d * (v - rest) > minRomPct * 0.4) {
          phase = 'out';
          dir = d;
          extreme = v;
          repStart = t;
          path = [raw];
          track = hist.slice(-4).map((h) => ({ t: h.t, d: d * (value(h) - rest!) }));
        }
      }
    } else if (rest !== null) {
      path.push(raw);
      if (track.length < 900) track.push({ t, d: dir * (v - rest) });
      if (path.length > 300) path.shift();
      const exc = dir * (extreme - rest);
      if (phase === 'out') {
        if (dir * (v - extreme) > 0) extreme = v;
        else if (dir * (extreme - v) > Math.max(1, exc * 0.15)) {
          if (exc >= minRomPct) phase = 'back';
          else if (dir * (v - rest) < minRomPct * 0.2) phase = 'rest';
        }
      } else if (dir * (v - extreme) > 0) {
        extreme = v;
        phase = 'out';
      } else if (dir * (v - rest) < exc * 0.25) {
        const rom = Math.abs(extreme - rest);
        const durationMs = t - repStart;
        const g = grade(rom, durationMs, path);
        completed = { index: reps.length + 1, status: g.status, cue: g.cue, rom: Math.round(rom * 10) / 10, durationMs, t, speed: liftSpeed(track, rom, axis === 'x' || dir === -1 ? 'out' : 'back') };
        reps.push(completed);
        lastRepAt = t;
        lastPath = path;
        lockedDir = dir;
        // reference = first rep, refined with the second
        if (!reference) reference = { rom, durationMs, path: [...path], wander: wanderOf(path) };
        else if (reps.length === 2)
          reference = {
            rom: (reference.rom + rom) / 2,
            durationMs: (reference.durationMs + durationMs) / 2,
            path: reference.path,
            wander: Math.min(reference.wander, wanderOf(path)),
          };
        rest = v;
        phase = 'rest';
      }
      if (phase !== 'rest' && t - repStart > 15000) {
        phase = 'rest';
        rest = null;
      }
    }

    const last = reps[reps.length - 1];
    if (completed) return out(completed.status, completed.cue, completed);
    if (last && t - lastRepAt < 1800) return out(last.status, last.cue);
    return out('good', rest === null ? 'Kurz ruhig halten' : null);
  }

  function summary() {
    return {
      reps: reps.length,
      good: reps.filter((r) => r.status === 'good').length,
      ok: reps.filter((r) => r.status === 'ok').length,
      bad: reps.filter((r) => r.status === 'bad').length,
      results: [...reps],
    };
  }

  /** object picked again (after it was lost): relearn the rest position, keep reps and reference */
  function resume() {
    ema = null;
    rest = null;
    stableSince = null;
    phase = 'rest';
    path = [];
    track = [];
    hist.length = 0;
  }

  return { update, summary, resume };
}

export type ObjectAnalyzer = ReturnType<typeof createObjectAnalyzer>;

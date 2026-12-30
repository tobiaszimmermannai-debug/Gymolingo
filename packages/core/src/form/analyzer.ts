/**
 * Live form analysis: feeds pose frames, counts reps and grades each one
 * (good = green, ok = yellow, bad = red).
 *
 * Rep counting is adaptive: the start position is learned whenever the value
 * holds still, a rep starts once the value moves away by a third of the minimal
 * range, the turnaround is detected with hysteresis and the rep counts when the
 * value is back near the start. Touch-and-go reps and pauses work, half reps
 * below the minimal range are ignored.
 */
import { FORM_EXERCISE_MAP, liftPhase, type FormExercise, type FormExerciseId, type FormRule, type FormStatus, type RuleCtx, type RuleResult } from './exercises';
import { PoseCtx, type PoseFrame, type View } from './pose';

export interface RepResult {
  index: number;
  status: FormStatus;
  cue: string;
  /** value at the turnaround (degrees) */
  extreme: number;
  /** time away from the start position and back (ms) */
  outMs: number;
  backMs: number;
  t: number;
  /** average speed of the lifting phase (metric units per second), null = not measurable */
  speed?: number | null;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface FormFeedback {
  /** required body parts visible */
  visible: boolean;
  view: View | null;
  status: FormStatus | 'none';
  cue: string | null;
  reps: number;
  phase: 'rest' | 'out' | 'back';
  /** start position learned, counting active */
  ready: boolean;
  metric: number | null;
  /** set on the frame a rep was completed */
  rep: RepResult | null;
  lastRep: RepResult | null;
  /** wrist trails of the current or last rep (normalized image coordinates) */
  trails: TrailPoint[][];
  /** hold exercises (plank): time in a valid position */
  holdMs: number;
  /** some required joints are hidden (equipment, weights): counting goes on, grading is softer */
  partial?: boolean;
}

export interface SetSummary {
  exercise: FormExerciseId;
  reps: number;
  good: number;
  ok: number;
  bad: number;
  avgOutMs: number | null;
  avgBackMs: number | null;
  results: RepResult[];
  /** hold exercises: seconds held in a valid position */
  holdMs: number;
}

const SEVERITY: Record<FormStatus, number> = { good: 0, ok: 1, bad: 2 };
const worse = (a: RuleResult | null, b: RuleResult | null) => (!a ? b : !b ? a : SEVERITY[b.status] > SEVERITY[a.status] ? b : a);

export const STATUS_LABEL_DE: Record<FormStatus | 'none', string> = { good: 'Sauber', ok: 'Okay', bad: 'Korrigieren', none: 'Nicht erkannt' };

const ALPHA = 0.35;
const STABLE_MS = 300;
/** short occlusions (arm in front of the knee, plate passing) keep the last state */
const GRACE_MS = 700;
/** values kept to find the start position without holding still first */
const HIST_MS = 3000;
const REP_TIMEOUT_MS = 15000;
const BANNER_MS = 1800;
const DEBOUNCE_FRAMES = 3;
/** the lifting speed is taken between these shares of the range (start and turnaround are fuzzy) */
const SPEED_FROM = 0.3;
const SPEED_TO = 0.85;

/**
 * Average speed of the lifting phase of one rep. `track` = movement away from the
 * start position over time, `range` = distance to the turnaround.
 */
export function liftSpeed(track: { t: number; d: number }[], range: number, phase: 'out' | 'back'): number | null {
  if (!(range > 0) || track.length < 4) return null;
  const lo = range * SPEED_FROM;
  const hi = range * SPEED_TO;
  // crossing time, interpolated between two frames
  const at = (i: number, level: number) => {
    const a = track[i - 1];
    const b = track[i];
    return a.t + ((level - a.d) / (b.d - a.d || 1)) * (b.t - a.t);
  };
  let from: number | null = null;
  let to: number | null = null;
  if (phase === 'out') {
    for (let i = 1; i < track.length && to === null; i++) {
      if (track[i - 1].d < lo && track[i].d >= lo) from = at(i, lo);
      if (track[i - 1].d < hi && track[i].d >= hi) to = at(i, hi);
    }
    from ??= track[0].d >= lo ? track[0].t : null;
  } else {
    for (let i = track.length - 1; i > 0 && from === null; i--) {
      if (track[i - 1].d > lo && track[i].d <= lo) to = at(i, lo);
      if (track[i - 1].d >= hi && track[i].d < hi) from = at(i, hi);
    }
    to ??= track[track.length - 1].t;
  }
  if (from === null || to === null || to - from < 40) return null;
  return Math.round(((hi - lo) / ((to - from) / 1000)) * 10) / 10;
}
const MAX_TRAIL = 150;

/** holding the lifted position this long completes the rep (exercises that end standing) */
const LIFTED_MS = 900;

export function createFormAnalyzer(id: FormExerciseId) {
  const ex: FormExercise = FORM_EXERCISE_MAP[id];
  const fixedDir = ex.direction === 'up' ? 1 : -1;

  let ema: number | null = null;
  let stableSince: number | null = null;
  /** value range while holding still */
  let stableMin = 0;
  let stableMax = 0;
  let rest: number | null = null;
  /** rest was guessed from a running movement and may still lie in the middle of it */
  let restGuessed = false;
  let phase: FormFeedback['phase'] = 'rest';
  /** rep already counted at the top, waiting for the way back */
  let counted: RepResult | null = null;
  let dir = fixedDir;
  /** free mode: direction of the first counted rep */
  let lockedDir: number | null = null;
  let extreme = 0;
  let extremeCtx: PoseCtx | null = null;
  let repStart = 0;
  let turnAt = 0;
  let startLean = 0;
  let startPose: PoseCtx | null = null;
  // hold mode (plank)
  let holdMs = 0;
  let lastHoldT: number | null = null;
  let repWorst: RuleResult | null = null;
  const results: RepResult[] = [];
  let lastRep: RepResult | null = null;
  let lastRepAt = -Infinity;
  let shown: FormStatus = 'good';
  let shownCue: string | null = null;
  let pending: FormStatus | null = null;
  let pendingCount = 0;
  let trails: TrailPoint[][] = [];
  /** movement away from the start position during the current rep (for the lifting speed) */
  let track: { t: number; d: number }[] = [];
  /** after a rep counted: wait for the start position to judge lockout / full extension */
  let settle: { result: RepResult; worst: RuleResult | null; best: number; ctx: PoseCtx; since: number; dir: number } | null = null;

  // free mode: which body part moves (hands, hips, shoulders), measured against a steady scale
  let scale: number | null = null;
  let freeKey: 'wrist' | 'hip' | 'shoulder' = 'wrist';
  const freeHist: { t: number; v: Record<string, number> }[] = [];

  // learned sensitivity: user corrections (+1 missed rep / -1 false rep) scale the minimal range
  let romScale = 1;
  const minRom = () => ex.minRom * romScale;
  /** recent smoothed values (rep mode) */
  const hist: { t: number; v: number }[] = [];
  let lastVisibleAt = -Infinity;
  let lastFb: FormFeedback | null = null;
  /** this frame: only part of the body visible */
  let partialNow = false;
  let lastPose: PoseCtx | null = null;

  const applies = (r: FormRule, view: View) => !r.views || r.views.includes(view);

  /** start position from the movement itself: the end of the range opposite to the rep direction */
  function inferRest(pose: PoseCtx, need: number) {
    if (ex.direction === 'auto' || hist.length < 3) return;
    let hi = -Infinity;
    let lo = Infinity;
    for (const h of hist) {
      hi = Math.max(hi, h.v);
      lo = Math.min(lo, h.v);
    }
    if (hi - lo < need) return;
    rest = fixedDir === -1 ? hi : lo;
    restGuessed = true;
    startLean = pose.leanSigned;
    startPose = pose;
  }

  function finalizeSettle(t: number) {
    if (!settle) return;
    const end = evalRules('end', { pose: settle.ctx, metric: settle.best, rest: rest ?? settle.best, startLean, start: startPose });
    const all = worse(settle.worst, end);
    if (all && all.status !== settle.result.status) {
      settle.result.status = all.status;
      settle.result.cue = all.cue ?? 'Ausführung prüfen';
      if (t - lastRepAt < BANNER_MS) show(settle.result.status, settle.result.cue, true);
    }
    // the start position this rep came back to
    if (rest !== null && Number.isFinite(settle.best)) {
      rest = settle.best;
      restGuessed = false;
      startLean = settle.ctx.leanSigned;
      startPose = settle.ctx;
    }
    settle = null;
  }

  function evalRules(when: FormRule['when'], ctx: RuleCtx, onlyAlways = false): RuleResult | null {
    let worst: RuleResult | null = null;
    for (const r of ex.rules) {
      if (r.when !== when || !applies(r, ctx.pose.view) || (onlyAlways && !r.always)) continue;
      worst = worse(worst, r.check(ctx));
    }
    // hidden joints are guessed by the model: no red verdicts on guesses
    if (partialNow && worst?.status === 'bad') return { ...worst, status: 'ok' };
    return worst;
  }

  function freeMetric(p: PoseCtx, frame: PoseFrame): number | null {
    scale = scale === null ? p.torsoLen : scale + 0.02 * (p.torsoLen - scale);
    const v: Record<string, number> = {};
    for (const k of ['wrist', 'hip', 'shoulder'] as const) {
      if (p.vis('left', k) >= 0.5 || p.vis('right', k) >= 0.5) v[k] = (p.mid(k).y / scale) * 100;
    }
    freeHist.push({ t: frame.t, v });
    while (freeHist.length && frame.t - freeHist[0].t > 4000) freeHist.shift();
    if (phase === 'rest') {
      const range = (k: string) => {
        const xs = freeHist.map((h) => h.v[k]).filter((x): x is number => x !== undefined);
        return xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
      };
      const best = (['wrist', 'hip', 'shoulder'] as const).reduce((a, k) => (range(k) > range(a) ? k : a), freeKey);
      if (best !== freeKey && range(best) > minRom() && range(best) > 1.5 * range(freeKey)) {
        freeKey = best;
        ema = rest = null;
        lockedDir = null;
      }
    }
    return v[freeKey] ?? null;
  }

  function pushTrail(p: PoseCtx, frame: PoseFrame) {
    if (!ex.path) return;
    const pt = (i: number) => ({ x: frame.image[i]?.x ?? 0, y: frame.image[i]?.y ?? 0 });
    const lw = pt(15);
    const rw = pt(16);
    // from the side only the near hand, the far one is hidden or runs on top of it
    const points = p.view === 'side' ? [p.side === 'left' ? lw : rw] : ex.path === 'dumbbells' ? [lw, rw] : [ { x: (lw.x + rw.x) / 2, y: (lw.y + rw.y) / 2 }];
    if (trails.length !== points.length) trails = points.map(() => []);
    points.forEach((q, i) => {
      trails[i].push(q);
      if (trails[i].length > MAX_TRAIL) trails[i].shift();
    });
  }

  function show(candidate: FormStatus, cue: string | null, immediate = false) {
    if (immediate || candidate === shown) {
      shown = candidate;
      shownCue = cue;
      pending = null;
      pendingCount = 0;
      return;
    }
    if (candidate === pending) pendingCount++;
    else {
      pending = candidate;
      pendingCount = 1;
    }
    if (pendingCount >= DEBOUNCE_FRAMES) {
      shown = candidate;
      shownCue = cue;
      pending = null;
      pendingCount = 0;
    }
  }

  function update(frame: PoseFrame): FormFeedback {
    const pose = new PoseCtx(frame, ex.required, lastPose);
    const t = frame.t;
    const base = { reps: results.length, lastRep, trails, rep: null as RepResult | null, holdMs };
    const both = !!ex.bothSides && pose.view !== 'side';
    let visible = pose.visible(ex.required, both);
    partialNow = false;
    if (!visible && ex.id !== 'free') {
      // front view with one arm/leg hidden: go on with the visible side
      partialNow = pose.partlyVisible(ex.required, both) || (both && pose.visible(ex.required, false));
      visible = partialNow;
    }
    const raw = visible ? (ex.id === 'free' ? freeMetric(pose, frame) : ex.metric(pose)) : null;
    if (raw === null || !Number.isFinite(raw)) {
      if (lastFb && t - lastVisibleAt < GRACE_MS) return { ...lastFb, rep: null };
      stableSince = null;
      lastHoldT = null;
      hist.length = 0;
      return { ...base, visible: false, view: visible ? pose.view : null, status: 'none', cue: 'Ganzen Körper ins Bild bringen', phase, ready: rest !== null, metric: null };
    }
    lastVisibleAt = t;
    lastPose = pose;

    ema = ema === null ? raw : ema + ALPHA * (raw - ema);

    if (ex.mode === 'hold') return (lastFb = updateHold(pose, t, base));

    hist.push({ t, v: ema });
    while (hist.length && t - hist[0].t > HIST_MS) hist.shift();

    // holding still = the value stays within a small band (no slow drift into the next rep)
    const stableTol = ex.stableTol ?? (ex.id === 'free' ? 4 : 6);
    if (stableSince === null || Math.max(stableMax, ema) - Math.min(stableMin, ema) > stableTol) {
      stableSince = t;
      stableMin = stableMax = ema;
    } else {
      stableMin = Math.min(stableMin, ema);
      stableMax = Math.max(stableMax, ema);
    }
    const stable = (ms: number) => stableSince !== null && t - stableSince >= ms;

    const ctx = (p: PoseCtx, metric: number): RuleCtx => ({ pose: p, metric, rest: rest ?? metric, startLean, start: startPose });
    let completed: RepResult | null = null;
    const finishRep = (backMs: number): RepResult => {
      const r: RepResult = {
        index: results.length + 1,
        status: repWorst?.status ?? 'good',
        cue: repWorst && repWorst.status !== 'good' ? (repWorst.cue ?? 'Ausführung prüfen') : 'Saubere Wiederholung',
        extreme: Math.round(extreme),
        outMs: Math.max(0, turnAt - repStart),
        backMs,
        t,
        // free mode: the metric is a height in the image (down = larger), lifting = upwards
        speed: liftSpeed(track, dir * (extreme - rest!), ex.id === 'free' ? (dir === -1 ? 'out' : 'back') : liftPhase(ex.id)),
      };
      results.push(r);
      lastRep = r;
      lastRepAt = t;
      return r;
    };

    const finishSettle = () => finalizeSettle(t);
    if (settle) {
      if (settle.dir * (ema - settle.best) < 0) {
        settle.best = ema;
        settle.ctx = pose;
      }
      if (stable(200) || t - settle.since > 1500) finishSettle();
    }

    if (phase === 'rest') {
      if (stable(STABLE_MS)) {
        rest = (stableMin + stableMax) / 2;
        restGuessed = false;
        startLean = pose.leanSigned;
        startPose = pose;
      } else if (rest !== null && ex.direction !== 'auto' && -fixedDir * (ema - rest) > (restGuessed ? 0 : minRom() * 0.35)) {
        // counting began in the middle of a rep or at the turning point: follow the movement to its real start position
        rest = ema;
        restGuessed = true;
        startLean = pose.leanSigned;
        startPose = pose;
      }
      // started right away without holding still: take the start position from the movement
      if (rest === null) inferRest(pose, minRom() * 0.8);
      if (rest !== null) {
        const d = ex.direction !== 'auto' ? fixedDir : (lockedDir ?? (Math.sign(ema - rest) || 1));
        // right after a rep: only start the next one once the movement turned around
        const turned = !settle || d * (ema - settle.best) > Math.max(5, minRom() * 0.15);
        if (turned && d * (ema - rest) > minRom() * 0.35) {
          phase = 'out';
          dir = d;
          extreme = ema;
          extremeCtx = pose;
          repStart = t;
          repWorst = null;
          counted = null;
          trails = [];
          track = hist.slice(-4).map((h) => ({ t: h.t, d: d * (h.v - rest!) }));
        }
      }
    } else if (rest !== null) {
      const exc = () => dir * (extreme - rest!);
      if (track.length < 900) track.push({ t, d: dir * (ema - rest) });
      if (phase === 'out') {
        if (dir * (ema - extreme) > 0) {
          extreme = ema;
          extremeCtx = pose;
        }
        if (dir * (extreme - ema) > Math.max(5, exc() * 0.15)) {
          if (exc() >= minRom()) {
            phase = 'back';
            turnAt = t;
            repWorst = worse(repWorst, evalRules('extreme', ctx(extremeCtx ?? pose, extreme)));
          } else if (dir * (ema - rest) < minRom() * 0.2) {
            phase = 'rest'; // half rep, not counted
          }
        }
      } else if (phase === 'back') {
        if (dir * (ema - extreme) > 0) {
          extreme = ema;
          extremeCtx = pose;
          phase = 'out';
        } else if (dir * (ema - rest) < exc() * 0.3) {
          const back = Math.max(0, t - turnAt);
          if (counted) {
            counted.outMs = Math.max(0, turnAt - repStart);
            counted.backMs = back;
            counted.t = t;
          } else completed = finishRep(back);
          settle = { result: counted ?? completed!, worst: repWorst, best: ema, ctx: pose, since: t, dir };
          lockedDir = dir;
          phase = 'rest';
        }
      }
      // standing still at the top: the rep is done, also when the weight is not put down any more
      if (ex.endsLifted && !counted && phase !== 'rest' && exc() >= minRom() && dir * (extreme - ema) < exc() * 0.15 && stable(LIFTED_MS)) {
        if (phase === 'out') {
          turnAt = stableSince ?? t;
          repWorst = worse(repWorst, evalRules('extreme', ctx(extremeCtx ?? pose, extreme)));
        }
        counted = completed = finishRep(0);
      }
      if (phase !== 'rest' && t - repStart > REP_TIMEOUT_MS) {
        phase = 'rest';
        rest = null;
      }
    }

    if (settle && phase === 'out' && !completed) finishSettle();

    // continuous rules and what the traffic light shows
    const moving = phase !== 'rest';
    if (moving) pushTrail(pose, frame);
    const live = rest !== null ? evalRules('frame', ctx(pose, ema), !moving) : null;
    if (moving) repWorst = worse(repWorst, live);

    let candidate: FormStatus = 'good';
    let cue: string | null = null;
    if (completed) {
      show(completed.status, completed.cue, true);
    } else {
      if (moving) {
        candidate = live?.status ?? 'good';
        cue = live?.cue ?? null;
      } else if (lastRep && t - lastRepAt < BANNER_MS) {
        candidate = lastRep.status;
        cue = lastRep.cue;
      } else {
        candidate = live?.status ?? 'good';
        cue = live?.cue ?? (rest === null ? 'Kurz ruhig in der Startposition halten' : partialNow ? 'Teilweise verdeckt, zählt weiter' : null);
      }
      if (!ex.views.includes(pose.view)) {
        cue = cue ?? (ex.recommended === 'front' ? 'Frontal zur Kamera stellen' : 'Seitlich zur Kamera stellen');
        if (candidate === 'good') candidate = 'ok';
      }
      show(candidate, cue);
    }

    lastFb = { ...base, rep: completed, reps: results.length, lastRep, visible: true, view: pose.view, status: shown, cue: shownCue, phase, ready: rest !== null, metric: Math.round(ema), partial: partialNow };
    return lastFb;
  }

  /**
   * User correction from the live screen. +1: a rep was missed, so smaller
   * movements count from now on (and the start position is taken from the
   * movement if it was not learned yet). -1: a rep was counted wrongly, so the
   * minimal range grows a little. Kept across sets.
   */
  function learn(delta: number) {
    if (delta > 0) {
      romScale = Math.max(0.55, romScale * 0.85);
      if (rest === null && lastPose) inferRest(lastPose, minRom() * 0.6);
    } else if (delta < 0) romScale = Math.min(1.4, romScale * 1.1);
  }

  /** hold exercises: time counts while the body is in position and not graded red */
  function updateHold(pose: PoseCtx, t: number, base: Omit<FormFeedback, 'visible' | 'view' | 'status' | 'cue' | 'phase' | 'ready' | 'metric'>): FormFeedback {
    const live = evalRules('frame', { pose, metric: ema!, rest: ema!, startLean, start: startPose });
    const inPos = ex.inPosition ? ex.inPosition(pose) : true;
    const counting = inPos && live?.status !== 'bad';
    if (counting && lastHoldT !== null) holdMs += Math.min(250, t - lastHoldT);
    lastHoldT = counting ? t : null;
    show(inPos ? (live?.status ?? 'good') : 'ok', inPos ? (live?.cue ?? (counting ? 'Halten' : null)) : 'In die Stützposition gehen');
    return { ...base, holdMs, visible: true, view: pose.view, status: shown, cue: shownCue, phase: 'rest', ready: true, metric: Math.round(ema!) };
  }

  function summary(): SetSummary {
    finalizeSettle(Infinity);
    const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
    return {
      exercise: id,
      reps: results.length,
      good: results.filter((r) => r.status === 'good').length,
      ok: results.filter((r) => r.status === 'ok').length,
      bad: results.filter((r) => r.status === 'bad').length,
      avgOutMs: avg(results.map((r) => r.outMs)),
      // a last rep held at the top has no way back
      avgBackMs: avg(results.map((r) => r.backMs).filter((ms, i) => ms > 0 || i < results.length - 1)),
      results: [...results],
      holdMs: Math.round(holdMs),
    };
  }

  function reset() {
    ema = rest = null;
    restGuessed = false;
    stableSince = null;
    phase = 'rest';
    results.length = 0;
    lastRep = null;
    lastRepAt = -Infinity;
    trails = [];
    track = [];
    settle = null;
    lockedDir = null;
    startPose = null;
    lastPose = null;
    counted = null;
    holdMs = 0;
    lastHoldT = null;
    shown = 'good';
    shownCue = null;
    freeHist.length = 0;
    scale = null;
    hist.length = 0;
    lastFb = null;
    lastVisibleAt = -Infinity;
  }

  return { exercise: ex, update, summary, reset, learn, sensitivity: () => romScale };
}

export type FormAnalyzer = ReturnType<typeof createFormAnalyzer>;

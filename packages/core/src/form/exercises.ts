/**
 * Exercises the camera form check understands: which value counts the reps and
 * which rules colour the traffic light. Thresholds follow common coaching
 * standards (e.g. squat to parallel, elbows at ~90° in the bench press); they
 * are guidance, not a medical assessment.
 *
 * Rule timing:
 *  - frame:   checked continuously while a rep is in motion (always=true: also at rest)
 *  - extreme: checked at the turnaround (bottom of a squat, top of a deadlift)
 *  - end:     checked when the rep is back at the start position
 */
import { vecAngle, vsub, type Joint, type PoseCtx, type View } from './pose';

export type FormStatus = 'good' | 'ok' | 'bad';
export type FormExerciseId =
  | 'squat'
  | 'deadlift'
  | 'bench'
  | 'ohp'
  | 'curl'
  | 'lateral'
  | 'pushup'
  | 'lunge'
  | 'row'
  | 'legpress'
  | 'rdl'
  | 'hipthrust'
  | 'kbswing'
  | 'backext'
  | 'dips'
  | 'pullup'
  | 'pulldown'
  | 'straightarm'
  | 'chestpress'
  | 'seatedrow'
  | 'fly'
  | 'reversefly'
  | 'shrug'
  | 'tricepsdown'
  | 'tricepsoverhead'
  | 'skullcrusher'
  | 'preacher'
  | 'wristcurl'
  | 'legext'
  | 'legcurl'
  | 'abduction'
  | 'adduction'
  | 'calf'
  | 'crunch'
  | 'legraise'
  | 'abwheel'
  | 'plank'
  | 'facepull'
  | 'free';

export interface RuleResult {
  status: FormStatus;
  cue?: string;
}

export interface RuleCtx {
  pose: PoseCtx;
  /** smoothed rep value (degrees) */
  metric: number;
  /** value at the start position */
  rest: number;
  /** torso lean (signed) when the rep started */
  startLean: number;
  /** pose at the start position (null until learned) */
  start: PoseCtx | null;
}

export interface FormRule {
  id: string;
  when: 'frame' | 'extreme' | 'end';
  /** frame rules: also check at rest (e.g. plank position) */
  always?: boolean;
  views?: View[];
  check: (c: RuleCtx) => RuleResult | null;
}

export interface FormExercise {
  id: FormExerciseId;
  label: string;
  equipment: 'barbell' | 'dumbbell' | 'bodyweight' | 'any';
  /** camera position the rules are made for */
  recommended: View;
  views: View[];
  setup: string;
  /** rep direction of the value from the start position; auto = either */
  direction: 'down' | 'up' | 'auto';
  /** minimal movement that counts as a rep (degrees; free mode: % torso length) */
  minRom: number;
  required: Joint[];
  /** front view needs both sides visible */
  bothSides?: boolean;
  metric: (p: PoseCtx) => number | null;
  rules: FormRule[];
  /** what the wrist trail shows */
  path?: 'bar' | 'dumbbells';
  /** reps (default) or holding a position for time (plank) */
  mode?: 'reps' | 'hold';
  /** a set can end in the lifted position (standing): holding it there completes the rep */
  endsLifted?: boolean;
  /** band in metric units that counts as holding still (default 6°) */
  stableTol?: number;
  /** hold mode: is the body in the hold position at all */
  inPosition?: (p: PoseCtx) => boolean;
}

/** good ≤ a < ok ≤ b < bad (or reversed when higher is better) */
function grade(value: number, good: number, ok: number, cues: { ok: string; bad: string }, higherIsBetter = false): RuleResult {
  const pass = (lim: number) => (higherIsBetter ? value >= lim : value <= lim);
  if (pass(good)) return { status: 'good' };
  if (pass(ok)) return { status: 'ok', cue: cues.ok };
  return { status: 'bad', cue: cues.bad };
}

const min2 = (r: { left: number; right: number }) => Math.min(r.left, r.right);
const avg2 = (r: { left: number; right: number }) => (r.left + r.right) / 2;

/** knee angle: one side in profile, both legs averaged from the front */
const kneeAngle = (p: PoseCtx) => (p.view === 'side' ? p.angle(p.side, 'hip', 'knee', 'ankle') : avg2(p.angles('hip', 'knee', 'ankle')));
const elbowAngle = (p: PoseCtx) => (p.view === 'side' ? p.angle(p.side, 'shoulder', 'elbow', 'wrist') : avg2(p.angles('shoulder', 'elbow', 'wrist')));
const elbowMin = (p: PoseCtx) => (p.view === 'side' ? p.angle(p.side, 'shoulder', 'elbow', 'wrist') : min2(p.angles('shoulder', 'elbow', 'wrist')));
const footMid = (p: PoseCtx) => {
  const h = p.img(p.side, 'heel');
  const f = p.img(p.side, 'foot');
  return { x: (h.x + f.x) / 2, y: (h.y + f.y) / 2, z: 0 };
};
/** bar position from the hands: wrist of the camera-side arm in profile */
const barPoint = (p: PoseCtx) => (p.view === 'side' ? p.img(p.side, 'wrist') : p.mid('wrist'));

/** torso swinging compared to the start of the rep */
const swingRule = (id: string, okDeg: number, badDeg: number, cue: string): FormRule => ({
  id,
  when: 'frame',
  views: ['side', 'diagonal'],
  check: (c) => grade(Math.abs(c.pose.leanSigned - c.startLean), okDeg, badDeg, { ok: cue, bad: cue }),
});

/** rule at the turnaround / when back at the start, graded on the rep value */
const extreme = (g: (m: number) => RuleResult, views?: View[]): FormRule => ({ id: 'extreme', when: 'extreme', views, check: ({ metric }) => g(metric) });
const end = (g: (m: number) => RuleResult, views?: View[]): FormRule => ({ id: 'end', when: 'end', views, check: ({ metric }) => g(metric) });
const frame = (check: FormRule['check'], views?: View[]): FormRule => ({ id: 'frame', when: 'frame', views, check });
/** knee distance in % of the hip width (front view) */
const kneeSpread = (p: PoseCtx) => (Math.abs(p.img('left', 'knee').x - p.img('right', 'knee').x) / (Math.abs(p.img('left', 'hip').x - p.img('right', 'hip').x) || 1e-6)) * 100;

export const FORM_EXERCISES: FormExercise[] = [
  {
    id: 'squat',
    label: 'Kniebeuge',
    equipment: 'barbell',
    recommended: 'side',
    views: ['side', 'front', 'diagonal'],
    setup: 'Seitlich filmen, Handy auf Hüfthöhe, ganzer Körper im Bild. Von vorne prüft die App die Knie.',
    direction: 'down',
    minRom: 35,
    required: ['shoulder', 'hip', 'knee', 'ankle'],
    metric: kneeAngle,
    path: 'bar',
    rules: [
      {
        id: 'depth',
        when: 'extreme',
        check: ({ pose, metric }) => {
          // hip crease at or below the knee (parallel) counts as deep enough
          const parallel = pose.view === 'side' && pose.img(pose.side, 'hip').y >= pose.img(pose.side, 'knee').y - 0.03 * pose.torsoLen;
          if (parallel || metric <= 95) return { status: 'good' };
          return grade(metric, 95, 112, { ok: 'Etwas tiefer gehen', bad: 'Zu flach, tiefer gehen' });
        },
      },
      {
        id: 'torso',
        when: 'frame',
        views: ['side'],
        check: ({ pose, metric }) => (metric > 145 ? null : grade(pose.lean, 45, 55, { ok: 'Brust etwas höher', bad: 'Oberkörper aufrechter halten' })),
      },
      {
        id: 'valgus',
        when: 'frame',
        views: ['front'],
        check: ({ pose, metric }) => {
          if (metric > 145) return null;
          const knees = Math.abs(pose.img('left', 'knee').x - pose.img('right', 'knee').x);
          const ankles = Math.abs(pose.img('left', 'ankle').x - pose.img('right', 'ankle').x) || 1e-6;
          return grade(knees / ankles, 0.9, 0.75, { ok: 'Knie leicht nach außen', bad: 'Knie nach außen drücken' }, true);
        },
      },
      {
        id: 'midfoot',
        when: 'frame',
        views: ['side'],
        check: ({ pose, metric }) => {
          // only with a bar on the back: hands close to the shoulders
          const wrist = pose.img(pose.side, 'wrist');
          const shoulder = pose.img(pose.side, 'shoulder');
          if (metric > 150 || Math.abs(wrist.y - shoulder.y) > 0.3 * pose.torsoLen) return null;
          return grade(pose.dx(wrist, footMid(pose)), 0.15, 0.25, { ok: 'Gewicht über der Fußmitte halten', bad: 'Stange über die Fußmitte bringen' });
        },
      },
    ],
  },
  {
    id: 'deadlift',
    label: 'Kreuzheben',
    equipment: 'barbell',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Stange, Füße und Kopf im Bild.',
    direction: 'up',
    endsLifted: true,
    minRom: 40,
    required: ['shoulder', 'hip', 'knee', 'ankle', 'wrist'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'knee'),
    path: 'bar',
    rules: [
      {
        id: 'lockout',
        when: 'extreme',
        check: ({ metric }) => grade(metric, 165, 155, { ok: 'Hüfte oben ganz strecken', bad: 'Oben komplett aufrichten' }, true),
      },
      {
        id: 'hyperextension',
        when: 'extreme',
        views: ['side'],
        check: ({ pose }) => (pose.leanSigned < -12 ? { status: 'ok', cue: 'Oben nicht nach hinten lehnen' } : { status: 'good' }),
      },
      {
        id: 'bar-close',
        when: 'frame',
        views: ['side'],
        check: ({ pose }) => grade(pose.dx(barPoint(pose), footMid(pose)), 0.17, 0.27, { ok: 'Stange näher am Körper', bad: 'Stange nah am Körper führen' }),
      },
    ],
  },
  {
    id: 'bench',
    label: 'Bankdrücken',
    equipment: 'barbell',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich auf Bankhöhe filmen, Arme und Oberkörper im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: (p) => p.angle(p.side, 'shoulder', 'elbow', 'wrist'),
    path: 'bar',
    rules: [
      {
        id: 'depth',
        when: 'extreme',
        check: ({ metric }) => grade(metric, 92, 108, { ok: 'Etwas tiefer, Stange zur Brust', bad: 'Zu kurz, bis zur Brust absenken' }),
      },
      {
        id: 'lockout',
        when: 'end',
        check: ({ metric }) => grade(metric, 155, 140, { ok: 'Oben ganz durchdrücken', bad: 'Arme oben strecken' }, true),
      },
      {
        id: 'forearm',
        when: 'frame',
        views: ['side'],
        check: ({ pose }) => {
          const e = pose.img(pose.side, 'elbow');
          const w = pose.img(pose.side, 'wrist');
          const tilt = Math.atan2(Math.abs(w.x - e.x), Math.abs(w.y - e.y)) * (180 / Math.PI);
          return grade(tilt, 18, 28, { ok: 'Handgelenk über dem Ellbogen', bad: 'Unterarme senkrecht halten' });
        },
      },
    ],
  },
  {
    id: 'ohp',
    label: 'Schulterdrücken',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'front', 'diagonal'],
    setup: 'Seitlich oder frontal filmen, Arme über dem Kopf im Bild.',
    direction: 'up',
    minRom: 50,
    required: ['shoulder', 'elbow', 'wrist', 'hip'],
    metric: elbowAngle,
    path: 'bar',
    rules: [
      {
        id: 'lockout',
        when: 'extreme',
        check: ({ metric }) => grade(metric, 160, 145, { ok: 'Oben ganz strecken', bad: 'Arme oben komplett strecken' }, true),
      },
      {
        id: 'stack',
        when: 'extreme',
        views: ['side'],
        check: ({ pose }) => grade(pose.dx(pose.img(pose.side, 'wrist'), pose.img(pose.side, 'shoulder')), 0.14, 0.24, { ok: 'Gewicht über den Kopf, nicht davor', bad: 'Stange über den Kopf drücken' }),
      },
      {
        id: 'back-lean',
        when: 'frame',
        views: ['side'],
        check: ({ pose }) => grade(Math.max(0, -pose.leanSigned), 10, 20, { ok: 'Bauch anspannen', bad: 'Nicht ins Hohlkreuz lehnen' }),
      },
    ],
  },
  {
    id: 'curl',
    label: 'Bizepscurl',
    equipment: 'dumbbell',
    recommended: 'side',
    views: ['side', 'front', 'diagonal'],
    setup: 'Seitlich oder frontal filmen, Oberkörper und Arme im Bild.',
    direction: 'down',
    minRom: 60,
    required: ['shoulder', 'elbow', 'wrist', 'hip'],
    metric: elbowMin,
    path: 'dumbbells',
    rules: [
      {
        id: 'top',
        when: 'extreme',
        check: ({ metric }) => grade(metric, 58, 78, { ok: 'Weiter hochcurlen', bad: 'Ganz hochcurlen' }),
      },
      {
        id: 'extension',
        when: 'end',
        check: ({ metric }) => grade(metric, 148, 132, { ok: 'Unten ganz strecken', bad: 'Arme unten strecken' }, true),
      },
      {
        id: 'elbow-drift',
        when: 'frame',
        views: ['side'],
        check: ({ pose }) => {
          const sh = pose.world(pose.side, 'shoulder');
          const drift = vecAngle(vsub(pose.world(pose.side, 'elbow'), sh), vsub(pose.world(pose.side, 'hip'), sh));
          return grade(drift, 22, 38, { ok: 'Ellbogen am Körper lassen', bad: 'Ellbogen nicht nach vorne ziehen' });
        },
      },
      swingRule('swing', 8, 15, 'Nicht mit Schwung arbeiten'),
    ],
  },
  {
    id: 'lateral',
    label: 'Seitheben',
    equipment: 'dumbbell',
    recommended: 'front',
    views: ['front', 'diagonal'],
    setup: 'Frontal filmen, beide Arme ausgestreckt im Bild.',
    direction: 'up',
    minRom: 40,
    bothSides: true,
    required: ['shoulder', 'elbow', 'hip'],
    metric: (p) => avg2(p.angles('hip', 'shoulder', 'elbow')),
    path: 'dumbbells',
    rules: [
      {
        id: 'height',
        when: 'extreme',
        check: ({ metric }) => {
          if (metric > 112) return { status: 'ok', cue: 'Nicht über Schulterhöhe' };
          return grade(metric, 78, 65, { ok: 'Etwas höher heben', bad: 'Bis auf Schulterhöhe heben' }, true);
        },
      },
      {
        id: 'symmetry',
        when: 'frame',
        check: ({ pose }) => {
          const a = pose.angles('hip', 'shoulder', 'elbow');
          return grade(Math.abs(a.left - a.right), 12, 22, { ok: 'Beide Arme gleich hoch', bad: 'Arme gleichmäßig heben' });
        },
      },
      {
        id: 'elbows',
        when: 'frame',
        check: ({ pose }) => grade(avg2(pose.angles('shoulder', 'elbow', 'wrist')), 140, 115, { ok: 'Arme fast gestreckt lassen', bad: 'Arme nicht so stark beugen' }, true),
      },
    ],
  },
  {
    id: 'pushup',
    label: 'Liegestütz',
    equipment: 'bodyweight',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich auf Bodenhöhe filmen, ganzer Körper im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow', 'wrist', 'hip', 'ankle'],
    metric: (p) => p.angle(p.side, 'shoulder', 'elbow', 'wrist'),
    rules: [
      {
        id: 'depth',
        when: 'extreme',
        check: ({ metric }) => grade(metric, 92, 108, { ok: 'Tiefer, Brust Richtung Boden', bad: 'Zu kurz, tiefer absenken' }),
      },
      {
        id: 'body-line',
        when: 'frame',
        always: true,
        views: ['side', 'diagonal'],
        check: ({ pose }) => {
          const s = pose.side;
          const line = pose.angle(s, 'shoulder', 'hip', 'ankle');
          const sh = pose.img(s, 'shoulder');
          const an = pose.img(s, 'ankle');
          const hip = pose.img(s, 'hip');
          const lineY = sh.y + ((an.y - sh.y) * (hip.x - sh.x)) / (an.x - sh.x || 1e-6);
          const cue = hip.y > lineY ? 'Hüfte hängt durch, Bauch anspannen' : 'Hüfte zu hoch, Körper gerade';
          return grade(line, 165, 155, { ok: 'Körper gerade halten', bad: cue }, true);
        },
      },
    ],
  },
  {
    id: 'lunge',
    label: 'Ausfallschritt',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, beide Beine im Bild.',
    direction: 'down',
    minRom: 35,
    required: ['shoulder', 'hip', 'knee', 'ankle'],
    bothSides: false,
    metric: (p) => min2(p.angles('hip', 'knee', 'ankle')),
    rules: [
      {
        id: 'depth',
        when: 'extreme',
        check: ({ metric }) => grade(metric, 100, 115, { ok: 'Etwas tiefer gehen', bad: 'Tiefer, vorderes Knie auf 90 Grad' }),
      },
      {
        id: 'torso',
        when: 'frame',
        views: ['side', 'diagonal'],
        check: ({ pose }) => grade(pose.lean, 20, 30, { ok: 'Oberkörper aufrecht', bad: 'Oberkörper aufrichten' }),
      },
    ],
  },
  {
    id: 'row',
    label: 'Vorgebeugtes Rudern',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Oberkörper und Arme im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow', 'wrist', 'hip'],
    metric: elbowMin,
    path: 'bar',
    rules: [
      {
        id: 'pull',
        when: 'extreme',
        check: ({ metric }) => grade(metric, 92, 110, { ok: 'Weiter zum Körper ziehen', bad: 'Ganz zum Bauch ziehen' }),
      },
      {
        id: 'hinge',
        when: 'frame',
        always: true,
        views: ['side'],
        check: ({ pose }) => (pose.lean >= 28 ? { status: 'good' } : { status: 'ok', cue: 'Oberkörper weiter vorbeugen' }),
      },
      swingRule('swing', 8, 15, 'Oberkörper ruhig halten'),
    ],
  },
  // ---------- legs on machines and hinges
  {
    id: 'legpress',
    label: 'Beinpresse',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Hüfte, Knie und Füße im Bild.',
    direction: 'down',
    minRom: 30,
    required: ['hip', 'knee', 'ankle'],
    metric: (p) => p.angle(p.side, 'hip', 'knee', 'ankle'),
    rules: [
      extreme((m) => grade(m, 95, 112, { ok: 'Tiefer, Knie Richtung Brust', bad: 'Zu kurz, tiefer gehen' })),
      end((m) => (m > 176 ? { status: 'ok', cue: 'Knie oben nicht ganz durchdrücken' } : { status: 'good' })),
    ],
  },
  {
    id: 'rdl',
    label: 'Rumänisches Kreuzheben',
    equipment: 'barbell',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Hantel, Hüfte und Füße im Bild.',
    direction: 'down',
    minRom: 35,
    required: ['shoulder', 'hip', 'knee', 'ankle', 'wrist'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'knee'),
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 112, 132, { ok: 'Hüfte weiter nach hinten schieben', bad: 'Tiefer, Hüfte nach hinten' })),
      end((m) => grade(m, 160, 148, { ok: 'Oben Hüfte ganz strecken', bad: 'Oben komplett aufrichten' }, true)),
      frame(({ pose }) => grade(pose.angle(pose.side, 'hip', 'knee', 'ankle'), 140, 122, { ok: 'Knie nur leicht beugen', bad: 'Nicht in die Hocke gehen' }, true), ['side', 'diagonal']),
      frame(({ pose }) => grade(pose.dx(pose.img(pose.side, 'wrist'), pose.img(pose.side, 'knee')), 0.22, 0.32, { ok: 'Hantel nah an den Beinen', bad: 'Hantel nah an den Beinen führen' }), ['side']),
    ],
  },
  {
    id: 'hipthrust',
    label: 'Hip Thrust',
    equipment: 'barbell',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich auf Bankhöhe filmen, Schultern bis Füße im Bild.',
    direction: 'up',
    minRom: 30,
    required: ['shoulder', 'hip', 'knee', 'ankle'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'knee'),
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 166, 152, { ok: 'Hüfte ganz hochdrücken', bad: 'Hüfte oben komplett strecken' }, true)),
      { id: 'shin', when: 'extreme', views: ['side', 'diagonal'], check: ({ pose }) => { const k = pose.angle(pose.side, 'hip', 'knee', 'ankle'); return k >= 70 && k <= 110 ? { status: 'good' } : { status: 'ok', cue: 'Füße so stellen, dass die Knie oben 90 Grad haben' }; } },
    ],
  },
  {
    id: 'kbswing',
    label: 'Kettlebell Swing',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, ganzer Körper und Kettlebell im Bild.',
    direction: 'up',
    endsLifted: true,
    minRom: 40,
    required: ['shoulder', 'hip', 'knee', 'wrist'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'knee'),
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 165, 154, { ok: 'Hüfte vorne ganz strecken', bad: 'Hüfte kraftvoll strecken' }, true)),
      { id: 'height', when: 'extreme', check: ({ pose }) => (pose.img(pose.side, 'wrist').y <= pose.img(pose.side, 'shoulder').y + 0.35 * pose.torsoLen ? { status: 'good' } : { status: 'ok', cue: 'Kettlebell auf Brusthöhe schwingen' }) },
      frame(({ pose }) => grade(pose.angle(pose.side, 'hip', 'knee', 'ankle'), 122, 100, { ok: 'Mehr Hüfte, weniger Kniebeuge', bad: 'Nicht in die Hocke, aus der Hüfte schwingen' }, true), ['side', 'diagonal']),
    ],
  },
  {
    id: 'backext',
    label: 'Hyperextension',
    equipment: 'bodyweight',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Oberkörper und Beine im Bild.',
    direction: 'up',
    endsLifted: true,
    minRom: 35,
    required: ['shoulder', 'hip', 'knee'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'knee'),
    rules: [extreme((m) => grade(m, 158, 145, { ok: 'Oben bis zur Geraden kommen', bad: 'Höher, bis der Körper gerade ist' }, true))],
  },
  // ---------- upper body
  {
    id: 'dips',
    label: 'Dips',
    equipment: 'bodyweight',
    recommended: 'side',
    views: ['side', 'diagonal', 'front'],
    setup: 'Seitlich filmen, Oberkörper und Arme im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: elbowAngle,
    rules: [
      extreme((m) => grade(m, 95, 110, { ok: 'Tiefer, Oberarme parallel zum Boden', bad: 'Zu kurz, tiefer gehen' })),
      end((m) => grade(m, 155, 140, { ok: 'Oben ganz strecken', bad: 'Arme oben strecken' }, true)),
      swingRule('swing', 12, 22, 'Kontrolliert, nicht schwingen'),
    ],
  },
  {
    id: 'pullup',
    label: 'Klimmzug',
    equipment: 'bodyweight',
    recommended: 'front',
    views: ['front', 'side', 'diagonal'],
    setup: 'Von vorne oder seitlich filmen, Stange und Oberkörper im Bild.',
    direction: 'down',
    minRom: 50,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: elbowAngle,
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 82, 100, { ok: 'Höher ziehen', bad: 'Zu kurz, höher ziehen' })),
      { id: 'chin', when: 'extreme', check: ({ pose }) => (pose.nose().y <= pose.top('wrist') + 0.06 * pose.torsoLen ? { status: 'good' } : { status: 'ok', cue: 'Kinn über die Stange' }) },
      end((m) => grade(m, 150, 135, { ok: 'Unten ganz strecken', bad: 'Unten Arme strecken' }, true)),
      swingRule('swing', 12, 22, 'Nicht schwingen'),
    ],
  },
  {
    id: 'pulldown',
    label: 'Latzug',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal', 'front'],
    setup: 'Seitlich filmen, Oberkörper und Arme im Bild.',
    direction: 'down',
    minRom: 50,
    required: ['shoulder', 'elbow', 'wrist', 'hip'],
    metric: elbowAngle,
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 85, 105, { ok: 'Stange bis zur Brust ziehen', bad: 'Weiter runterziehen' })),
      end((m) => grade(m, 150, 135, { ok: 'Oben ganz strecken', bad: 'Arme oben strecken' }, true)),
      frame(({ pose }) => grade(pose.lean, 30, 40, { ok: 'Weniger zurücklehnen', bad: 'Nicht so weit zurücklehnen' }), ['side']),
    ],
  },
  {
    id: 'straightarm',
    label: 'Überzüge am Kabel',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Arme und Oberkörper im Bild.',
    direction: 'down',
    minRom: 50,
    required: ['shoulder', 'elbow', 'wrist', 'hip'],
    metric: (p) => p.angle(p.side, 'hip', 'shoulder', 'wrist'),
    rules: [
      extreme((m) => grade(m, 38, 58, { ok: 'Bis zu den Oberschenkeln ziehen', bad: 'Weiter nach unten ziehen' })),
      frame(({ pose }) => grade(pose.angle(pose.side, 'shoulder', 'elbow', 'wrist'), 145, 125, { ok: 'Arme fast gestreckt lassen', bad: 'Arme nicht beugen' }, true)),
    ],
  },
  {
    id: 'chestpress',
    label: 'Brustpresse',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Arme und Oberkörper im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: (p) => p.angle(p.side, 'shoulder', 'elbow', 'wrist'),
    rules: [
      extreme((m) => grade(m, 95, 112, { ok: 'Weiter zurück bis zur Brust', bad: 'Zu kurz, weiter zurück' })),
      end((m) => grade(m, 155, 140, { ok: 'Vorne Arme strecken', bad: 'Arme vorne strecken' }, true)),
    ],
  },
  {
    id: 'seatedrow',
    label: 'Rudern sitzend',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Oberkörper und Arme im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow', 'wrist', 'hip'],
    metric: elbowMin,
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 95, 112, { ok: 'Griff bis zum Bauch ziehen', bad: 'Weiter zum Körper ziehen' })),
      end((m) => grade(m, 145, 130, { ok: 'Vorne Arme strecken', bad: 'Arme vorne ganz strecken' }, true)),
      swingRule('swing', 10, 18, 'Oberkörper ruhig halten'),
    ],
  },
  {
    id: 'fly',
    label: 'Fliegende',
    equipment: 'any',
    recommended: 'front',
    views: ['front', 'diagonal', 'side'],
    setup: 'Von vorne oder schräg filmen, beide Arme im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow'],
    metric: (p) => p.armSpread,
    path: 'dumbbells',
    rules: [
      extreme((m) => grade(m, 50, 75, { ok: 'Hände weiter zusammenführen', bad: 'Arme ganz zusammenführen' })),
      frame(({ pose }) => grade(avg2(pose.angles('shoulder', 'elbow', 'wrist')), 128, 108, { ok: 'Ellbogen nur leicht beugen', bad: 'Arme nicht so stark beugen' }, true)),
    ],
  },
  {
    id: 'reversefly',
    label: 'Reverse Fly',
    equipment: 'any',
    recommended: 'front',
    views: ['front', 'diagonal', 'side'],
    setup: 'Von vorne oder hinten filmen, beide Arme im Bild.',
    direction: 'up',
    minRom: 40,
    required: ['shoulder', 'elbow'],
    metric: (p) => p.armSpread,
    path: 'dumbbells',
    rules: [
      extreme((m) => grade(m, 140, 115, { ok: 'Arme weiter öffnen', bad: 'Arme ganz nach außen führen' }, true)),
      frame(({ pose }) => grade(avg2(pose.angles('shoulder', 'elbow', 'wrist')), 140, 118, { ok: 'Arme gestreckt lassen', bad: 'Arme nicht beugen' }, true)),
    ],
  },
  {
    id: 'shrug',
    label: 'Shrugs',
    equipment: 'dumbbell',
    recommended: 'front',
    views: ['front', 'diagonal', 'side'],
    setup: 'Von vorne filmen, Kopf, Schultern und Arme im Bild.',
    direction: 'down',
    minRom: 7,
    stableTol: 2.5,
    required: ['shoulder', 'elbow', 'wrist'],
    // distance shoulders → nose in % torso length; shrugging makes it smaller
    metric: (p) => ((p.mid('shoulder').y - p.nose().y) / p.torsoLen) * 100,
    rules: [
      { id: 'height', when: 'extreme', check: ({ metric, rest }) => grade(rest - metric, 10, 7, { ok: 'Schultern höher ziehen', bad: 'Schultern ganz hochziehen' }, true) },
      frame(({ pose }) => grade(min2(pose.angles('shoulder', 'elbow', 'wrist')), 150, 135, { ok: 'Arme gestreckt lassen', bad: 'Nicht mit den Armen ziehen' }, true)),
    ],
  },
  {
    id: 'tricepsdown',
    label: 'Trizepsdrücken',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal', 'front'],
    setup: 'Seitlich filmen, Oberkörper und Arme im Bild.',
    direction: 'up',
    minRom: 45,
    required: ['shoulder', 'elbow', 'wrist', 'hip'],
    metric: elbowAngle,
    rules: [
      extreme((m) => grade(m, 158, 143, { ok: 'Unten ganz strecken', bad: 'Arme unten komplett strecken' }, true)),
      frame(({ pose }) => grade(pose.upperArmToTorso(pose.side), 25, 40, { ok: 'Ellbogen am Körper fixieren', bad: 'Ellbogen nicht nach vorne bewegen' }), ['side', 'diagonal']),
      swingRule('swing', 10, 18, 'Oberkörper ruhig halten'),
    ],
  },
  {
    id: 'tricepsoverhead',
    label: 'Trizepsstrecken über Kopf',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal', 'front'],
    setup: 'Seitlich filmen, Arme über dem Kopf im Bild.',
    direction: 'up',
    minRom: 45,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: elbowAngle,
    rules: [
      extreme((m) => grade(m, 155, 140, { ok: 'Oben ganz strecken', bad: 'Arme oben komplett strecken' }, true)),
      frame(({ pose }) => {
        const e = pose.img(pose.side, 'elbow');
        const s = pose.img(pose.side, 'shoulder');
        return grade(vecAngle({ x: e.x - s.x, y: e.y - s.y, z: 0 }, { x: 0, y: -1, z: 0 }), 32, 48, { ok: 'Ellbogen nach oben richten', bad: 'Oberarme senkrecht halten' });
      }, ['side', 'diagonal']),
    ],
  },
  {
    id: 'skullcrusher',
    label: 'French Press',
    equipment: 'barbell',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich auf Bankhöhe filmen, Arme und Kopf im Bild.',
    direction: 'up',
    minRom: 45,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: (p) => p.angle(p.side, 'shoulder', 'elbow', 'wrist'),
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 150, 135, { ok: 'Arme oben strecken', bad: 'Arme oben komplett strecken' }, true)),
      frame(({ pose, start }) => (start ? grade(Math.abs(pose.upperArmToTorso(pose.side) - start.upperArmToTorso(start.side)), 15, 25, { ok: 'Oberarme ruhig halten', bad: 'Nur die Unterarme bewegen' }) : null)),
    ],
  },
  {
    id: 'preacher',
    label: 'Scottcurls',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Arme und Polster im Bild.',
    direction: 'down',
    minRom: 50,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: (p) => p.angle(p.side, 'shoulder', 'elbow', 'wrist'),
    path: 'bar',
    rules: [
      extreme((m) => grade(m, 60, 80, { ok: 'Weiter hochcurlen', bad: 'Ganz hochcurlen' })),
      end((m) => grade(m, 140, 125, { ok: 'Unten weiter strecken', bad: 'Arme unten strecken' }, true)),
    ],
  },
  {
    id: 'wristcurl',
    label: 'Unterarmcurls',
    equipment: 'dumbbell',
    recommended: 'side',
    views: ['side', 'diagonal', 'front'],
    setup: 'Seitlich und nah filmen, Unterarm und Hand im Bild.',
    direction: 'auto',
    minRom: 20,
    stableTol: 4,
    required: ['elbow', 'wrist', 'index'],
    metric: (p) => p.angle(p.side, 'elbow', 'wrist', 'index'),
    rules: [],
  },
  // ---------- leg isolation
  {
    id: 'legext',
    label: 'Beinstrecker',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Hüfte, Knie und Füße im Bild.',
    direction: 'up',
    minRom: 40,
    required: ['hip', 'knee', 'ankle'],
    metric: (p) => p.angle(p.side, 'hip', 'knee', 'ankle'),
    rules: [extreme((m) => grade(m, 160, 145, { ok: 'Oben ganz strecken', bad: 'Beine oben komplett strecken' }, true))],
  },
  {
    id: 'legcurl',
    label: 'Beinbeuger',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Hüfte, Knie und Füße im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['hip', 'knee', 'ankle'],
    metric: (p) => p.angle(p.side, 'hip', 'knee', 'ankle'),
    rules: [
      extreme((m) => grade(m, 82, 100, { ok: 'Weiter anfersen', bad: 'Fersen weiter zum Po ziehen' })),
      end((m) => grade(m, 150, 135, { ok: 'Unten weiter strecken', bad: 'Beine unten strecken' }, true)),
    ],
  },
  {
    id: 'abduction',
    label: 'Abduktoren',
    equipment: 'any',
    recommended: 'front',
    views: ['front', 'diagonal'],
    setup: 'Von vorne filmen, Hüfte und Knie im Bild.',
    direction: 'up',
    minRom: 25,
    bothSides: true,
    required: ['hip', 'knee'],
    metric: kneeSpread,
    rules: [],
  },
  {
    id: 'adduction',
    label: 'Adduktoren',
    equipment: 'any',
    recommended: 'front',
    views: ['front', 'diagonal'],
    setup: 'Von vorne filmen, Hüfte und Knie im Bild.',
    direction: 'down',
    minRom: 25,
    bothSides: true,
    required: ['hip', 'knee'],
    metric: kneeSpread,
    rules: [],
  },
  {
    id: 'calf',
    label: 'Wadenheben',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich und tief filmen, Füße groß im Bild.',
    direction: 'up',
    minRom: 8,
    stableTol: 3,
    required: ['ankle', 'heel', 'foot'],
    // heel lift: angle of the heel→toe line against the floor (image)
    metric: (p) => {
      const h = p.img(p.side, 'heel');
      const f = p.img(p.side, 'foot');
      return (Math.atan2(f.y - h.y, Math.abs(f.x - h.x) || 1e-6) * 180) / Math.PI;
    },
    rules: [{ id: 'height', when: 'extreme', check: ({ metric, rest }) => grade(metric - rest, 16, 11, { ok: 'Höher auf die Zehen', bad: 'Ganz hoch auf die Zehenspitzen' }, true) }],
  },
  // ---------- core
  {
    id: 'crunch',
    label: 'Crunch',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, Oberkörper und Hüfte im Bild.',
    direction: 'down',
    minRom: 20,
    required: ['shoulder', 'hip', 'knee'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'knee'),
    rules: [{ id: 'rom', when: 'extreme', check: ({ metric, rest }) => grade(rest - metric, 30, 22, { ok: 'Weiter einrollen', bad: 'Oberkörper weiter einrollen' }, true) }],
  },
  {
    id: 'legraise',
    label: 'Beinheben',
    equipment: 'bodyweight',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich filmen, ganzer Körper im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'hip', 'knee'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'knee'),
    rules: [extreme((m) => grade(m, 100, 125, { ok: 'Beine höher heben', bad: 'Beine mindestens auf Hüfthöhe' })), swingRule('swing', 10, 18, 'Nicht schwingen')],
  },
  {
    id: 'abwheel',
    label: 'Ab Wheel',
    equipment: 'bodyweight',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich auf Bodenhöhe filmen, ganzer Körper im Bild.',
    direction: 'up',
    minRom: 35,
    required: ['shoulder', 'wrist', 'hip', 'knee'],
    metric: (p) => p.angle(p.side, 'hip', 'shoulder', 'wrist'),
    rules: [frame(({ pose }) => grade(pose.angle(pose.side, 'shoulder', 'hip', 'knee'), 150, 135, { ok: 'Bauch anspannen', bad: 'Hüfte nicht durchhängen lassen' }, true))],
  },
  {
    id: 'plank',
    label: 'Unterarmstütz',
    equipment: 'bodyweight',
    recommended: 'side',
    views: ['side', 'diagonal'],
    setup: 'Seitlich auf Bodenhöhe filmen, ganzer Körper im Bild.',
    direction: 'down',
    minRom: 10,
    mode: 'hold',
    required: ['shoulder', 'hip', 'ankle'],
    metric: (p) => p.angle(p.side, 'shoulder', 'hip', 'ankle'),
    // body (shoulder → ankle) roughly horizontal, also when the hips sag
    inPosition: (p) => {
      const sh = p.img(p.side, 'shoulder');
      const an = p.img(p.side, 'ankle');
      return vecAngle({ x: sh.x - an.x, y: sh.y - an.y, z: 0 }, { x: 0, y: -1, z: 0 }) >= 55;
    },
    rules: [
      {
        id: 'body-line',
        when: 'frame',
        always: true,
        check: ({ pose }) => {
          const s = pose.side;
          const sh = pose.img(s, 'shoulder');
          const an = pose.img(s, 'ankle');
          const hip = pose.img(s, 'hip');
          const lineY = sh.y + ((an.y - sh.y) * (hip.x - sh.x)) / (an.x - sh.x || 1e-6);
          return grade(pose.angle(s, 'shoulder', 'hip', 'ankle'), 165, 155, { ok: 'Körper gerade halten', bad: hip.y > lineY ? 'Hüfte hängt durch' : 'Hüfte zu hoch' }, true);
        },
      },
    ],
  },
  {
    id: 'facepull',
    label: 'Face Pulls',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'diagonal', 'front'],
    setup: 'Seitlich oder von vorne filmen, Kopf und Arme im Bild.',
    direction: 'down',
    minRom: 40,
    required: ['shoulder', 'elbow', 'wrist'],
    metric: elbowMin,
    path: 'dumbbells',
    rules: [
      { id: 'face', when: 'extreme', check: ({ pose }) => (pose.top('wrist') <= pose.nose().y + 0.12 * pose.torsoLen ? { status: 'good' } : { status: 'ok', cue: 'Seil Richtung Stirn ziehen' }) },
      { id: 'elbows', when: 'extreme', check: ({ pose }) => (pose.img(pose.side, 'elbow').y <= pose.img(pose.side, 'shoulder').y + 0.12 * pose.torsoLen ? { status: 'good' } : { status: 'ok', cue: 'Ellbogen hoch halten' }) },
    ],
  },
  {
    id: 'free',
    label: 'Freier Modus',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'front', 'diagonal'],
    setup: 'Tippe im Bild auf Stange, Hantel oder Scheibe. Ohne Antippen zählt die App deine Hände.',
    direction: 'auto',
    minRom: 22,
    required: ['shoulder', 'hip'],
    // vertical position of the hands or hips in % torso length, whichever moves (see analyzer)
    metric: () => null,
    path: 'dumbbells',
    rules: [],
  },
];

export const FORM_EXERCISE_MAP = Object.fromEntries(FORM_EXERCISES.map((e) => [e.id, e])) as Record<FormExerciseId, FormExercise>;

/** exercises that start with the lowering phase: the lifting (concentric) phase is the way back */
const LIFT_ON_WAY_BACK = new Set<FormExerciseId>(['squat', 'bench', 'pushup', 'lunge', 'legpress', 'rdl', 'dips', 'chestpress', 'abwheel']);
export const liftPhase = (id: FormExerciseId): 'out' | 'back' => (LIFT_ON_WAY_BACK.has(id) ? 'back' : 'out');

/** catalog exercise → form check pattern (every catalog exercise has one) */
export const FORM_FOR_EXERCISE: Record<string, FormExerciseId> = {
  'bench-press': 'bench',
  'incline-bench-press': 'bench',
  'db-bench-press': 'bench',
  'incline-db-press': 'bench',
  'machine-chest-press': 'chestpress',
  'smith-incline-press': 'bench',
  'cable-fly': 'fly',
  'pec-deck': 'fly',
  'db-fly': 'fly',
  dips: 'dips',
  'push-up': 'pushup',
  deadlift: 'deadlift',
  'barbell-row': 'row',
  'db-row': 'row',
  'pull-up': 'pullup',
  'chin-up': 'pullup',
  'lat-pulldown': 'pulldown',
  'close-grip-pulldown': 'pulldown',
  'seated-cable-row': 'seatedrow',
  'machine-row': 'seatedrow',
  'straight-arm-pulldown': 'straightarm',
  shrug: 'shrug',
  'back-extension': 'backext',
  'overhead-press': 'ohp',
  'db-shoulder-press': 'ohp',
  'machine-shoulder-press': 'ohp',
  'lateral-raise': 'lateral',
  'cable-lateral-raise': 'lateral',
  'reverse-fly': 'reversefly',
  'face-pull': 'facepull',
  'barbell-curl': 'curl',
  'db-curl': 'curl',
  'hammer-curl': 'curl',
  'cable-curl': 'curl',
  'preacher-curl': 'preacher',
  'triceps-pushdown': 'tricepsdown',
  'overhead-triceps-extension': 'tricepsoverhead',
  'db-triceps-extension': 'tricepsoverhead',
  'skull-crusher': 'skullcrusher',
  'close-grip-bench': 'bench',
  'wrist-curl': 'wristcurl',
  squat: 'squat',
  'front-squat': 'squat',
  'hack-squat': 'legpress',
  'leg-press': 'legpress',
  'bulgarian-split-squat': 'lunge',
  lunge: 'lunge',
  'leg-extension': 'legext',
  'romanian-deadlift': 'rdl',
  'db-romanian-deadlift': 'rdl',
  'lying-leg-curl': 'legcurl',
  'seated-leg-curl': 'legcurl',
  'hip-thrust': 'hipthrust',
  'hip-abduction': 'abduction',
  'hip-adduction': 'adduction',
  'standing-calf-raise': 'calf',
  'seated-calf-raise': 'calf',
  'goblet-squat': 'squat',
  'kb-swing': 'kbswing',
  plank: 'plank',
  'cable-crunch': 'crunch',
  'hanging-leg-raise': 'legraise',
  'ab-wheel': 'abwheel',
  'band-pull-apart': 'reversefly',
};

/** pattern for any exercise id: catalog mapping, a pattern id itself, else free mode (own exercises) */
export function formIdFor(id: string | null | undefined): FormExerciseId {
  if (!id) return 'free';
  if (id in FORM_FOR_EXERCISE) return FORM_FOR_EXERCISE[id];
  if (id in FORM_EXERCISE_MAP) return id as FormExerciseId;
  return 'free';
}

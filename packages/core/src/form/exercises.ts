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
export type FormExerciseId = 'squat' | 'deadlift' | 'bench' | 'ohp' | 'curl' | 'lateral' | 'pushup' | 'lunge' | 'row' | 'free';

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
  {
    id: 'free',
    label: 'Freie Übung',
    equipment: 'any',
    recommended: 'side',
    views: ['side', 'front', 'diagonal'],
    setup: 'Ganzer Körper im Bild. Die App zählt nur Wiederholungen.',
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

/** catalog exercise → form check (for the camera button in a workout) */
export const FORM_FOR_EXERCISE: Record<string, FormExerciseId> = {
  squat: 'squat',
  'front-squat': 'squat',
  'goblet-squat': 'squat',
  deadlift: 'deadlift',
  'romanian-deadlift': 'deadlift',
  'db-romanian-deadlift': 'deadlift',
  'bench-press': 'bench',
  'incline-bench-press': 'bench',
  'db-bench-press': 'bench',
  'incline-db-press': 'bench',
  'close-grip-bench': 'bench',
  'smith-incline-press': 'bench',
  'overhead-press': 'ohp',
  'db-shoulder-press': 'ohp',
  'barbell-curl': 'curl',
  'db-curl': 'curl',
  'hammer-curl': 'curl',
  'cable-curl': 'curl',
  'lateral-raise': 'lateral',
  'cable-lateral-raise': 'lateral',
  'push-up': 'pushup',
  lunge: 'lunge',
  'bulgarian-split-squat': 'lunge',
  'barbell-row': 'row',
  'db-row': 'row',
};

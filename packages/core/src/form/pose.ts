/**
 * Pose geometry for the camera form check. Input are MediaPipe Pose landmarks:
 * 33 points, `image` normalized to the frame (x right, y down, 0..1) and `world`
 * in metres (same axes, origin between the hips). Joint angles use the 3D world
 * points (independent of the camera angle); "vertical" references such as torso
 * lean use the image, so the phone should stand upright.
 */

export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface PoseFrame {
  /** timestamp in ms */
  t: number;
  /** frame width / height, makes image x and y comparable */
  aspect: number;
  image: Landmark[];
  world?: Landmark[] | null;
}

export type Side = 'left' | 'right';
export type Joint = 'shoulder' | 'elbow' | 'wrist' | 'index' | 'hip' | 'knee' | 'ankle' | 'heel' | 'foot';
export type View = 'side' | 'front' | 'diagonal';

/** MediaPipe Pose landmark indices */
export const POSE_INDEX: Record<Side, Record<Joint, number>> = {
  left: { shoulder: 11, elbow: 13, wrist: 15, index: 19, hip: 23, knee: 25, ankle: 27, heel: 29, foot: 31 },
  right: { shoulder: 12, elbow: 14, wrist: 16, index: 20, hip: 24, knee: 26, ankle: 28, heel: 30, foot: 32 },
};
export const NOSE_INDEX = 0;

/** Bones drawn as skeleton (landmark index pairs). */
export const SKELETON: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31],
  [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
];

export interface Vec {
  x: number;
  y: number;
  z: number;
}

const DEG = 180 / Math.PI;

export const vsub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const vmid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
export const vlen = (a: Vec) => Math.hypot(a.x, a.y, a.z);
export const vdist = (a: Vec, b: Vec) => vlen(vsub(a, b));

/** Angle between two vectors in degrees (0..180). */
export function vecAngle(a: Vec, b: Vec): number {
  const la = vlen(a);
  const lb = vlen(b);
  if (!la || !lb) return 0;
  const cos = (a.x * b.x + a.y * b.y + a.z * b.z) / (la * lb);
  return Math.acos(Math.max(-1, Math.min(1, cos))) * DEG;
}

/** Interior angle at b (a-b-c) in degrees. */
export const jointAngle = (a: Vec, b: Vec, c: Vec) => vecAngle(vsub(a, b), vsub(c, b));

export const MIN_VISIBILITY = 0.5;

/** how much better (sum of visibilities) the other body side must be seen before the analysis changes sides */
const SIDE_SWITCH = 0.4;

/** One frame with helpers: chosen side, view, 2D and 3D points. */
export class PoseCtx {
  readonly t: number;
  readonly side: Side;
  readonly view: View;
  /** +1 when the person faces right in the image, -1 left (side view) */
  readonly facing: 1 | -1;
  readonly torsoLen: number;

  constructor(
    private readonly frame: PoseFrame,
    required: Joint[] = [],
    /** frame before: side and view only change when they clearly do, so that values do not jump */
    prev: PoseCtx | null = null,
  ) {
    this.t = frame.t;
    const score = (s: Side) => required.reduce((a, j) => a + this.vis(s, j), 0) + this.vis(s, 'shoulder') + this.vis(s, 'hip');
    const lead = score('left') - score('right');
    this.side = prev && Math.abs(lead) < SIDE_SWITCH ? prev.side : lead >= 0 ? 'left' : 'right';
    const sl = this.img('left', 'shoulder');
    const sr = this.img('right', 'shoulder');
    const hm = vmid(this.img('left', 'hip'), this.img('right', 'hip'));
    const sm = vmid(sl, sr);
    this.torsoLen = Math.max(1e-6, Math.hypot(sm.x - hm.x, sm.y - hm.y));
    const width = Math.abs(sl.x - sr.x) / this.torsoLen;
    this.view = width < (prev?.view === 'side' ? 0.42 : 0.35) ? 'side' : width > (prev?.view === 'front' ? 0.48 : 0.55) ? 'front' : 'diagonal';
    const nose = this.point(NOSE_INDEX, false);
    let dir = nose.x - sm.x;
    if (Math.abs(dir) < 0.02 * this.torsoLen) dir = this.img(this.side, 'foot').x - this.img(this.side, 'heel').x;
    this.facing = dir >= 0 ? 1 : -1;
  }

  private point(i: number, world: boolean): Vec {
    const src = world && this.frame.world?.length ? this.frame.world : this.frame.image;
    const p = src[i] ?? { x: 0, y: 0, z: 0 };
    return world && this.frame.world?.length ? { x: p.x, y: p.y, z: p.z ?? 0 } : { x: p.x * this.frame.aspect, y: p.y, z: 0 };
  }

  /** aspect-corrected image point (z = 0) */
  img(side: Side, joint: Joint): Vec {
    return this.point(POSE_INDEX[side][joint], false);
  }

  /** 3D world point (falls back to the image point) */
  world(side: Side, joint: Joint): Vec {
    return this.point(POSE_INDEX[side][joint], true);
  }

  vis(side: Side, joint: Joint): number {
    const l = this.frame.image[POSE_INDEX[side][joint]];
    return l ? (l.visibility ?? 1) : 0;
  }

  visible(joints: Joint[], both: boolean): boolean {
    const sides: Side[] = both ? ['left', 'right'] : [this.side];
    return sides.every((s) => joints.every((j) => this.vis(s, j) >= MIN_VISIBILITY));
  }

  /**
   * Partly hidden body (bench, plates, dumbbells in front of a joint): every joint
   * is inside the frame and estimated, at least half of them are clearly visible.
   */
  partlyVisible(joints: Joint[], both: boolean): boolean {
    const inFrame = (s: Side, j: Joint) => {
      const l = this.frame.image[POSE_INDEX[s][j]];
      return !!l && l.x > -0.02 && l.x < 1.02 && l.y > -0.02 && l.y < 1.02 && (l.visibility ?? 1) >= 0.05;
    };
    const ok = (s: Side) => joints.every((j) => inFrame(s, j)) && joints.filter((j) => this.vis(s, j) >= MIN_VISIBILITY).length >= Math.ceil(joints.length / 2);
    return both ? ok('left') && ok('right') : ok(this.side);
  }

  /** 3D joint angle a-b-c on one side */
  angle(side: Side, a: Joint, b: Joint, c: Joint): number {
    return jointAngle(this.world(side, a), this.world(side, b), this.world(side, c));
  }

  /** seen from the side the far arm or leg is hidden and its position only guessed */
  private guessed(side: Side, joints: Joint[]): boolean {
    return this.view === 'side' && side !== this.side && joints.some((j) => this.vis(side, j) < MIN_VISIBILITY);
  }

  /** angle on both sides; a hidden far side counts like the near one */
  angles(a: Joint, b: Joint, c: Joint): Record<Side, number> {
    const of = (s: Side) => this.angle(this.guessed(s, [a, b, c]) ? this.side : s, a, b, c);
    return { left: of('left'), right: of('right') };
  }

  /** image height of the higher one of both joints; a hidden far one is ignored */
  top(joint: Joint): number {
    const y = (s: Side) => this.img(this.guessed(s, [joint]) ? this.side : s, joint).y;
    return Math.min(y('left'), y('right'));
  }

  mid(joint: Joint): Vec {
    return vmid(this.img('left', joint), this.img('right', joint));
  }

  /** torso angle to vertical in degrees (image), 0 = upright */
  get lean(): number {
    const v = vsub(this.mid('shoulder'), this.mid('hip'));
    return vecAngle({ x: v.x, y: v.y, z: 0 }, { x: 0, y: -1, z: 0 });
  }

  /** torso lean signed: + forward (towards the face), - backwards (side view) */
  get leanSigned(): number {
    const v = vsub(this.mid('shoulder'), this.mid('hip'));
    return Math.sign(v.x * this.facing || 1) * this.lean;
  }

  /** nose (image) */
  nose(): Vec {
    return this.point(NOSE_INDEX, false);
  }

  /** 3D angle between both upper arms (fly / reverse fly), view independent */
  get armSpread(): number {
    const arm = (s: Side) => vsub(this.world(s, 'elbow'), this.world(s, 'shoulder'));
    const far: Side = this.side === 'left' ? 'right' : 'left';
    const near = arm(this.side);
    if (!this.guessed(far, ['elbow'])) return vecAngle(near, arm(far));
    // hidden far arm: mirror image of the near one, both move together
    const axis = vsub(this.world(this.side, 'shoulder'), this.world(far, 'shoulder'));
    const k = (2 * (near.x * axis.x + near.y * axis.y + near.z * axis.z)) / (vlen(axis) ** 2 || 1);
    return vecAngle(near, { x: near.x - k * axis.x, y: near.y - k * axis.y, z: near.z - k * axis.z });
  }

  /** angle between the upper arm and the torso (elbow drift), 3D */
  upperArmToTorso(side: Side): number {
    const sh = this.world(side, 'shoulder');
    return vecAngle(vsub(this.world(side, 'elbow'), sh), vsub(this.world(side, 'hip'), sh));
  }

  /** horizontal distance between two image points in torso lengths */
  dx(a: Vec, b: Vec): number {
    return Math.abs(a.x - b.x) / this.torsoLen;
  }
}

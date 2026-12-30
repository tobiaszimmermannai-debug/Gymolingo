/**
 * What of the skeleton is drawn. The model always returns both body sides; seen
 * from the side the far one is only guessed and would show up as a second dot next
 * to shoulder and hip. Then only the near side is drawn, plus a far arm or leg
 * that is really visible on its own (lunge).
 */
import { MIN_VISIBILITY, POSE_INDEX, SKELETON, type Joint, type Landmark, type Side } from './pose';

export interface SkeletonDrawing {
  bones: [Landmark, Landmark][];
  joints: Landmark[];
}

/** distance of both shoulders / hips in torso lengths: below = side view, above = both sides again */
const SIDE_ENTER = 0.3;
const SIDE_LEAVE = 0.42;
/** how much better the other side must be seen before the near side changes */
const SWITCH = 0.6;
/** a far limb this far (torso lengths) from the near one is visible on its own */
const APART_ENTER = 0.4;
const APART_LEAVE = 0.25;

const SIDE_JOINTS: Joint[] = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'];
const LIMBS: Record<'arm' | 'leg', { root: Joint; rest: Joint[] }> = {
  arm: { root: 'shoulder', rest: ['elbow', 'wrist'] },
  leg: { root: 'hip', rest: ['knee', 'ankle'] },
};
const FEET: Joint[] = ['heel', 'foot'];

/** Keeps the view between frames, so that nothing flickers at the limits. */
export function createSkeletonView() {
  let near: Side | null = null;
  const far = { arm: false, leg: false };

  return (pose: Landmark[], aspect: number): SkeletonDrawing => {
    const at = (s: Side, j: Joint) => pose[POSE_INDEX[s][j]];
    const vis = (p: Landmark | undefined) => (p ? (p.visibility ?? 1) : 0);
    const dist = (a: Landmark, b: Landmark) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);

    // landmark index -> drawn point; null = not drawn
    const use = new Map<number, Landmark | null>();
    const complete = pose.length >= 33;
    if (complete) {
      const torso = Math.max(1e-6, (dist(at('left', 'shoulder'), at('left', 'hip')) + dist(at('right', 'shoulder'), at('right', 'hip'))) / 2);
      const width = Math.max(dist(at('left', 'shoulder'), at('right', 'shoulder')), dist(at('left', 'hip'), at('right', 'hip'))) / torso;
      if (width > (near ? SIDE_LEAVE : SIDE_ENTER)) {
        near = null;
        far.arm = far.leg = false;
      } else {
        const seen = (s: Side) => SIDE_JOINTS.reduce((a, j) => a + vis(at(s, j)), 0);
        const diff = seen('left') - seen('right');
        if (!near) near = diff >= 0 ? 'left' : 'right';
        else if (diff > SWITCH) near = 'left';
        else if (diff < -SWITCH) near = 'right';
      }
      if (near) {
        const n = near;
        const f: Side = n === 'left' ? 'right' : 'left';
        for (const limb of ['arm', 'leg'] as const) {
          const { root, rest } = LIMBS[limb];
          const apart = Math.max(...rest.map((j) => dist(at(n, j), at(f, j)))) / torso;
          far[limb] = rest.every((j) => vis(at(f, j)) >= MIN_VISIBILITY) && apart > (far[limb] ? APART_LEAVE : APART_ENTER);
          // one shoulder, one hip: a visible far limb starts there as well
          use.set(POSE_INDEX[f][root], far[limb] ? at(n, root) : null);
          if (!far[limb]) for (const j of limb === 'leg' ? [...rest, ...FEET] : rest) use.set(POSE_INDEX[f][j], null);
        }
      }
    }

    const point = (i: number) => {
      const p = use.has(i) ? use.get(i) : pose[i];
      return p && vis(p) >= MIN_VISIBILITY ? p : null;
    };
    const bones: [Landmark, Landmark][] = [];
    const joints = new Set<Landmark>();
    const torsoBone = (i: number) => i === 11 || i === 12 || i === 23 || i === 24;
    const drawn = new Set<string>();
    for (const [a, b] of SKELETON) {
      const p = point(a);
      const q = point(b);
      if (!p || !q || p === q) continue;
      // both torso sides fall together in the side view
      if (near && torsoBone(a) && torsoBone(b)) {
        if (drawn.has('torso')) continue;
        drawn.add('torso');
      }
      bones.push([p, q]);
      // only joints that belong to a drawn bone, no lone dots
      joints.add(p);
      joints.add(q);
    }
    return { bones, joints: [...joints] };
  };
}

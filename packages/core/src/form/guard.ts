/**
 * "Is that really the body?" The pose model reports high visibility even when it
 * sticks to a rack, a bar or a bench, so its own confidence is no help. A second,
 * independent model looks at the same frame: on a real body both agree, on
 * equipment they do not (measured on gym photos: real bodies up to 0.07 of the
 * body size apart, wrong ones from 0.12).
 */
import type { Landmark } from './pose';

/** mean joint distance relative to the body size up to which two looks count as the same body */
export const AGREE_MAX = 0.085;
/** once confirmed a little more is fine: in deep positions the models differ by up to 0.11 */
export const KEEP_MAX = 0.115;

const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26];
const swap = (j: number) => (j % 2 ? j + 1 : j - 1);

/** Mean distance of the main joints of two poses, 1 = size of the body. null = not comparable. */
export function poseDistance(a: Landmark[] | null, b: Landmark[] | null, aspect: number): number | null {
  if (!a || !b || a.length < 27 || b.length < 27) return null;
  const xs = JOINTS.map((j) => a[j].x * aspect);
  const ys = JOINTS.map((j) => a[j].y);
  const size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (!(size > 0)) return null;
  const mean = (map: (j: number) => number) => {
    let sum = 0;
    let n = 0;
    for (const j of JOINTS) {
      const p = a[j];
      const q = b[map(j)];
      // hidden for both: only guessed
      if ((p.visibility ?? 1) < 0.5 && (q.visibility ?? 1) < 0.5) continue;
      sum += Math.hypot((p.x - q.x) * aspect, p.y - q.y) / size;
      n++;
    }
    return n >= 4 ? sum / n : Infinity;
  };
  // left and right are often mixed up from the side or from behind, that is still the same body
  const d = Math.min(mean((j) => j), mean(swap));
  return Number.isFinite(d) ? d : null;
}

/** Undoes a clockwise image rotation of `deg` degrees (offset from the image centre). */
export function rotateBack(x: number, y: number, deg: number): [number, number] {
  const a = (-deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

/** time between two checks while everything is fine */
const CHECK_MS = 900;
/** while searching and after a disagreement the next look follows quickly */
const RECHECK_MS = 150;
/** looks that are judged together, one per angle: from a single angle both models can be wrong in the same way */
const WINDOW = 4;
const NEED = 3;

export interface BodyGuard {
  /** the tracked points are confirmed as a body and may be used */
  readonly trusted: boolean;
  due(t: number): boolean;
  /** result of a second look; true = start the search again */
  check(t: number, distance: number | null): boolean;
}

export function createBodyGuard(checkMs = CHECK_MS): BodyGuard {
  let trusted = false;
  /** misses of the last looks: 0 = agreed, 1 = disagreed */
  let looks: number[] = [];
  let last = -Infinity;
  return {
    get trusted() {
      return trusted;
    },
    due: (t) => t - last >= (trusted && !looks[looks.length - 1] ? checkMs : RECHECK_MS),
    check(t, distance) {
      last = t;
      const agreed = distance !== null && distance <= (trusted ? KEEP_MAX : AGREE_MAX);
      // once confirmed, the second model seeing nobody says less than seeing somebody elsewhere
      looks = [...looks, agreed ? 0 : trusted && distance === null ? 0.5 : 1].slice(-WINDOW);
      const misses = looks.reduce((a, b) => a + b, 0);
      if (misses > WINDOW - NEED) {
        trusted = false;
        looks = [];
        return true;
      }
      if (looks.length - misses >= NEED) trusted = true;
      return false;
    },
  };
}

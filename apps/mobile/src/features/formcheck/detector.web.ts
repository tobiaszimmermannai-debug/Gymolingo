/**
 * MediaPipe Pose Landmarker in the browser. The runtime and the models are
 * served by the app itself (public/mediapipe, copied by scripts/pose-assets.mjs),
 * so the analysis works offline and no video ever leaves the phone.
 * Version must match the pinned @mediapipe/tasks-vision dependency.
 */
import { createBodyGuard, poseDistance, rotateBack, type Landmark } from '@gymolingo/core';
import { DEV_TOOLS } from '@/features/devtools';

const VERSION = 'v1.5.0';

export interface DetectedPose {
  image: Landmark[];
  world: Landmark[] | null;
}

export interface PoseDetector {
  detect(video: HTMLVideoElement, t: number): DetectedPose | null;
  close(): void;
  /** GPU or CPU, for the info line */
  backend: string;
  /** something is followed, but it is not confirmed as a body (rack, bar, bench) */
  readonly unsure: boolean;
}

/** full = precise: the big model follows the body, a second one confirms it; lite = fast, without the check */
export type Accuracy = 'lite' | 'full';

type Vision = {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> };
  PoseLandmarker: {
    createFromOptions(fileset: unknown, options: unknown): Promise<{
      detectForVideo(src: HTMLVideoElement | HTMLCanvasElement, t: number): { landmarks?: Landmark[][]; worldLandmarks?: Landmark[][] };
      close(): void;
    }>;
  };
};

declare global {
  interface Window {
    /** E2E tests: synthetic poses instead of the model (dev builds only) */
    __gymolingoPoseMock?: (t: number) => DetectedPose | null;
  }
}

const root = () => `${window.location.origin}${(process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '')}/mediapipe/${VERSION}`;
// native dynamic import: the bundle is loaded from the app's own files, not bundled
const nativeImport = new Function('u', 'return import(u)') as (u: string) => Promise<Vision>;
let visionPromise: Promise<Vision> | null = null;

type Landmarker = Awaited<ReturnType<Vision['PoseLandmarker']['createFromOptions']>>;

/** angles tried when searching for the body: lying people are found better in a turned image */
const ANGLES = [0, 90, 270, 180];
/** slower than this per frame: the mid-size model follows and the big one only checks */
const SLOW_MS = 130;
const SLOW_CHECK_MS = 1500;

type Source = HTMLVideoElement | HTMLCanvasElement;

/** copy of the current camera image: the video runs on while the first model works, both must see the same frame */
function frameCopy() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  return (video: HTMLVideoElement): Source => {
    if (!ctx) return video;
    const k = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.round(video.videoWidth * k);
    const h = Math.round(video.videoHeight * k);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.drawImage(video, 0, 0, w, h);
    return canvas;
  };
}

/** draws the frame turned around its centre and maps the points back */
function turnedView() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  return (src: Source, w: number, h: number, deg: number, run: (src: Source) => DetectedPose | null): DetectedPose | null => {
    if (!deg || !ctx) return run(src);
    const size = Math.round(Math.max(w, h));
    if (canvas.width !== size) canvas.width = canvas.height = size;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size, size);
    ctx.translate(size / 2, size / 2);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(src, -w / 2, -h / 2, w, h);
    const p = run(canvas);
    if (!p) return null;
    return {
      image: p.image.map((l) => {
        const [x, y] = rotateBack((l.x - 0.5) * size, (l.y - 0.5) * size, deg);
        return { ...l, x: x / w + 0.5, y: y / h + 0.5 };
      }),
      world:
        p.world?.map((l) => {
          const [x, y] = rotateBack(l.x, l.y, deg);
          return { ...l, x, y };
        }) ?? null,
    };
  };
}

export async function createPoseDetector(accuracy: Accuracy): Promise<PoseDetector> {
  if (DEV_TOOLS && typeof window.__gymolingoPoseMock === 'function') {
    const mock = window.__gymolingoPoseMock;
    return { detect: (_v, t) => mock(t), close: () => undefined, backend: 'Test', unsure: false };
  }
  visionPromise ??= nativeImport(`${root()}/vision_bundle.mjs`).catch((e) => {
    visionPromise = null;
    throw e;
  });
  const vision = await visionPromise;
  const fileset = await vision.FilesetResolver.forVisionTasks(`${root()}/wasm`);
  let backend = 'GPU';
  const load = async (model: 'lite' | 'full' | 'heavy') => {
    const options = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetPath: `${root()}/pose_landmarker_${model}.task`, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    const lm = await vision.PoseLandmarker.createFromOptions(fileset, options('GPU')).catch(() => {
      backend = 'CPU';
      return vision.PoseLandmarker.createFromOptions(fileset, options('CPU'));
    });
    let lastT = 0;
    const run = (src: Source, t: number): DetectedPose | null => {
      // MediaPipe needs strictly increasing timestamps
      lastT = Math.max(t, lastT + 1);
      const r = lm.detectForVideo(src, lastT);
      const image = r.landmarks?.[0];
      return image ? { image, world: r.worldLandmarks?.[0] ?? null } : null;
    };
    return { lm, run };
  };

  if (accuracy === 'lite') {
    const { lm, run } = await load('lite');
    return { backend, unsure: false, detect: run, close: () => lm.close() };
  }

  const loaded = await Promise.allSettled([load('heavy'), load('full')]);
  const [heavy, full] = loaded.map((r) => (r.status === 'fulfilled' ? r.value : null));
  if (!heavy || !full) {
    // e.g. offline before the big model was stored, or not enough memory: one model without the check
    const only = heavy ?? full;
    if (!only) throw new Error('pose models not available');
    return { backend, unsure: false, detect: only.run, close: () => only.lm.close() };
  }

  const blank = document.createElement('canvas');
  blank.width = blank.height = 64;
  blank.getContext('2d')?.fillRect(0, 0, 64, 64);
  /** forgets the followed region: the next frame is searched from scratch */
  const forget = (m: { lm: Landmarker; run: (src: HTMLCanvasElement, t: number) => unknown }, t: number) => void m.run(blank, t);

  const view = turnedView();
  const copy = frameCopy();
  let tracker = heavy;
  let checker = full;
  let guard = createBodyGuard();
  let angle = 0;
  let checkAngle = 0;
  let empty = 0;
  let seen = false;
  const times: number[] = [];
  const detector: PoseDetector = {
    backend,
    get unsure() {
      return seen && !guard.trusted;
    },
    detect(video, t) {
      const t0 = performance.now();
      const checking = guard.due(t);
      const frame = checking || angle ? copy(video) : video;
      const [w, h] = frame instanceof HTMLCanvasElement ? [frame.width, frame.height] : [video.videoWidth, video.videoHeight];
      const pose = view(frame, w, h, ANGLES[angle], (src) => tracker.run(src, t));
      // the first frames include the warm-up
      if (tracker === heavy && times.length < 14 && times.push(performance.now() - t0) === 14) {
        const median = times.slice(5).sort((a, b) => a - b)[4];
        if (median > SLOW_MS) {
          [tracker, checker] = [full, heavy];
          guard = createBodyGuard(SLOW_CHECK_MS);
          forget(tracker, t);
          return null;
        }
      }
      if (!pose) {
        // nobody found: try the other angles as well
        if (++empty % 4 === 0) angle = (angle + 1) % ANGLES.length;
        if (empty > 20) seen = false;
        return null;
      }
      empty = 0;
      seen = true;
      if (checking) {
        checkAngle = (checkAngle + 1) % ANGLES.length;
        // always a fresh search, otherwise the second model would stick to equipment as well
        forget(checker, t);
        const second = view(frame, w, h, ANGLES[checkAngle], (src) => checker.run(src, t));
        const distance = poseDistance(pose.image, second?.image ?? null, w / h);
        if (DEV_TOOLS) console.debug(`pose check ${ANGLES[angle]}/${ANGLES[checkAngle]} ${distance?.toFixed(3) ?? 'none'} ${tracker === heavy ? 'heavy' : 'full'} ${backend} ${Math.round(performance.now() - t0)}ms`);
        if (guard.check(t, distance)) {
          angle = (angle + 1) % ANGLES.length;
          forget(tracker, t);
        }
      }
      return guard.trusted ? pose : null;
    },
    close: () => {
      heavy.lm.close();
      full.lm.close();
    },
  };
  return detector;
}

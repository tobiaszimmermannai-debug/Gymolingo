/**
 * MediaPipe Pose Landmarker in the browser. The runtime and the models are
 * served by the app itself (public/mediapipe, copied by scripts/pose-assets.mjs),
 * so the analysis works offline and no video ever leaves the phone.
 * Version must match the pinned @mediapipe/tasks-vision dependency.
 */
import type { Landmark } from '@gymolingo/core';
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
}

type Vision = {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> };
  PoseLandmarker: {
    createFromOptions(fileset: unknown, options: unknown): Promise<{
      detectForVideo(video: HTMLVideoElement, t: number): { landmarks?: Landmark[][]; worldLandmarks?: Landmark[][] };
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

export async function createPoseDetector(accuracy: 'lite' | 'full'): Promise<PoseDetector> {
  if (DEV_TOOLS && typeof window.__gymolingoPoseMock === 'function') {
    const mock = window.__gymolingoPoseMock;
    return { detect: (_v, t) => mock(t), close: () => undefined, backend: 'Test' };
  }
  visionPromise ??= nativeImport(`${root()}/vision_bundle.mjs`).catch((e) => {
    visionPromise = null;
    throw e;
  });
  const vision = await visionPromise;
  const fileset = await vision.FilesetResolver.forVisionTasks(`${root()}/wasm`);
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: `${root()}/pose_landmarker_${accuracy}.task`, delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  let backend = 'GPU';
  let landmarker;
  try {
    landmarker = await vision.PoseLandmarker.createFromOptions(fileset, options('GPU'));
  } catch {
    backend = 'CPU';
    landmarker = await vision.PoseLandmarker.createFromOptions(fileset, options('CPU'));
  }
  let lastT = 0;
  return {
    backend,
    detect(video, t) {
      // MediaPipe needs strictly increasing timestamps
      const ts = Math.max(t, lastT + 1);
      lastT = ts;
      const r = landmarker.detectForVideo(video, ts);
      const image = r.landmarks?.[0];
      return image ? { image, world: r.worldLandmarks?.[0] ?? null } : null;
    },
    close: () => landmarker.close(),
  };
}

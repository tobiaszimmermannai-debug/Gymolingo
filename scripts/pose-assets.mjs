// Copies the MediaPipe pose runtime into the PWA (apps/mobile/public/mediapipe/<version>)
// and downloads the pose models once (cached in node_modules/.cache). Everything is
// then served from the app itself: the camera analysis runs offline on the phone.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'node_modules/@mediapipe/tasks-vision');
const version = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version;
const out = join(root, 'apps/mobile/public/mediapipe', `v${version}`);
const cache = join(root, 'node_modules/.cache/pose-models');
const MODELS = {
  'pose_landmarker_lite.task': 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  'pose_landmarker_full.task': 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task',
  'pose_landmarker_heavy.task': 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task',
};

mkdirSync(join(out, 'wasm'), { recursive: true });
mkdirSync(cache, { recursive: true });
copyFileSync(join(pkgDir, 'vision_bundle.mjs'), join(out, 'vision_bundle.mjs'));
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) copyFileSync(join(pkgDir, 'wasm', f), join(out, 'wasm', f));

for (const [name, url] of Object.entries(MODELS)) {
  const cached = join(cache, name);
  if (!existsSync(cached) || statSync(cached).size < 1_000_000) {
    let lastError;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        writeFileSync(cached, Buffer.from(await res.arrayBuffer()));
        lastError = null;
        break;
      } catch (e) {
        lastError = e;
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
    if (lastError) throw new Error(`Pose model ${name} could not be downloaded: ${lastError.message}`);
  }
  copyFileSync(cached, join(out, name));
}
console.log(`pose assets ready: apps/mobile/public/mediapipe/v${version}`);

import { expect, test, type Page } from '@playwright/test';
import { completeOnboarding } from './helpers';

/**
 * Camera form check: Chromium's fake camera stands in for the phone camera.
 * One test runs the real MediaPipe model (loads offline from the app), the
 * others feed synthetic squat poses so reps and the traffic light are exact.
 */
test.use({
  permissions: ['camera'],
  launchOptions: {
    executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
});

/** side-view squats, 2 s per rep after 1.2 s standing still; mode via window.__squatMode ('good' | 'shallow' | 'stand') */
async function mockSquats(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __squatMode: string; __gymolingoPoseMock: (t: number) => unknown };
    w.__squatMode = 'good';
    let t0: number | null = null;
    const D = Math.PI / 180;
    const aspect = 640 / 480;
    w.__gymolingoPoseMock = (t: number) => {
      t0 ??= t;
      const el = t - t0;
      const k = el < 1200 || w.__squatMode === 'stand' ? 0 : (1 - Math.cos((2 * Math.PI * ((el - 1200) % 2000)) / 2000)) / 2;
      const bottom = w.__squatMode === 'shallow' ? 125 : 85;
      const knee = 175 + (bottom - 175) * k;
      const ankle = { x: 0.62, y: 0.9 };
      const tilt = (180 - knee) * 0.4;
      const kp = { x: ankle.x + 0.22 * Math.sin(tilt * D), y: ankle.y - 0.22 * Math.cos(tilt * D) };
      const u = { x: -Math.sin(tilt * D), y: Math.cos(tilt * D) };
      const rot = (v: { x: number; y: number }, d: number) => ({ x: v.x * Math.cos(d * D) - v.y * Math.sin(d * D), y: v.x * Math.sin(d * D) + v.y * Math.cos(d * D) });
      const c1 = rot(u, knee);
      const c2 = rot(u, -knee);
      const dir = c1.x < c2.x ? c1 : c2;
      const hip = { x: kp.x + 0.22 * dir.x, y: kp.y + 0.22 * dir.y };
      const mid = ankle.x + 0.015;
      const lean = Math.asin(Math.max(-1, Math.min(1, (mid - hip.x) / 0.28)));
      const sh = { x: hip.x + 0.28 * Math.sin(lean), y: hip.y - 0.28 * Math.cos(lean) };
      const pts: Record<number, { x: number; y: number }> = {
        0: { x: sh.x + 0.04, y: sh.y - 0.07 },
        11: sh,
        13: { x: sh.x - 0.05, y: sh.y + 0.06 },
        15: { x: sh.x - 0.01, y: sh.y },
        23: hip,
        25: kp,
        27: ankle,
        29: { x: ankle.x - 0.03, y: ankle.y + 0.02 },
        31: { x: ankle.x + 0.06, y: ankle.y + 0.02 },
      };
      const image = [];
      const world = [];
      for (let i = 0; i < 33; i++) {
        const left = pts[i] ?? pts[i - 1] ?? pts[0];
        const p = pts[i] ? left : i >= 11 && pts[i - 1] ? { x: left.x + 0.004, y: left.y } : pts[0];
        image.push({ x: p.x / aspect, y: p.y, z: 0, visibility: pts[i] || (i >= 11 && pts[i - 1]) ? 0.95 : 0.2 });
        world.push({ x: p.x, y: p.y, z: 0 });
      }
      return { image, world };
    };
  });
}

test('camera tab: squats counted and graded, +/- correction, countdown, 2 recordings per exercise, delete', async ({ page }) => {
  await mockSquats(page);
  await completeOnboarding(page);
  await page.getByTestId('tab-camera').click();
  await expect(page.getByTestId('camera-screen')).toBeVisible();
  await expect(page.getByTestId('camera-recordings-count')).toHaveText('max. 3 pro Übung');

  // keep at most 2 recordings per exercise, 3 s countdown before recording
  await page.getByTestId('camera-max-minus').click();
  await expect(page.getByTestId('camera-max-value')).toHaveText('2');
  await page.getByTestId('camera-delay-3').click();

  await page.getByTestId('camera-ex-search').fill('kniebeuge');
  await page.getByTestId('camera-ex-squat').click();
  await expect(page.getByTestId('live-screen')).toBeVisible();
  await expect(page.getByTestId('live-reps')).toHaveText('2', { timeout: 20_000 });
  await expect(page.getByTestId('live-status')).toContainText('Sauber');
  await expect(page.getByTestId('live-rep-dots').locator('div[aria-label*="Sauber"]')).toHaveCount(2);

  // manual correction while standing still
  await page.evaluate(() => ((window as unknown as { __squatMode: string }).__squatMode = 'stand'));
  await page.waitForTimeout(2200);
  const n = Number(await page.getByTestId('live-reps').innerText());
  await page.getByTestId('live-plus').click();
  await expect(page.getByTestId('live-reps')).toHaveText(String(n + 1));
  await page.getByTestId('live-minus').click();
  await expect(page.getByTestId('live-reps')).toHaveText(String(n));

  // shallow reps turn red with a cue
  await page.evaluate(() => ((window as unknown as { __squatMode: string }).__squatMode = 'shallow'));
  await expect(page.getByTestId('live-cue')).toContainText('Zu flach', { timeout: 15_000 });
  await expect(page.getByTestId('live-status')).toContainText('Korrigieren');

  // the countdown can be cancelled, nothing is recorded
  await page.getByTestId('live-record').click();
  await expect(page.getByTestId('live-countdown')).toBeVisible();
  await page.waitForTimeout(1100);
  await page.getByTestId('live-record').click();
  await expect(page.getByTestId('live-countdown')).toHaveCount(0);
  await expect(page.getByTestId('live-record-time')).toHaveText('Aufnahme 3 s');
  await page.waitForTimeout(1100);

  // three recordings: the third asks before replacing the oldest
  for (let i = 0; i < 3; i++) {
    await page.getByTestId('live-record').click();
    if (i === 2) await page.getByTestId('replace-confirm').click();
    await expect(page.getByTestId('live-record-time')).toContainText('0:0', { timeout: 6000 });
    await page.waitForTimeout(2300);
    await page.getByTestId('live-record').click();
    await expect(page.getByTestId('live-toast')).toContainText('Aufnahme gespeichert');
    await expect(page.getByTestId('live-toast')).toHaveCount(0, { timeout: 6000 });
  }

  await page.getByTestId('live-finish').click();
  await expect(page.getByTestId('summary-sheet')).toContainText('Wiederholungen');
  await page.getByTestId('summary-done').click();
  await expect(page.getByTestId('camera-screen')).toBeVisible();
  await expect(page.getByTestId('camera-group')).toHaveCount(1);
  await expect(page.getByTestId('camera-group-count')).toHaveText('2/2');
  await expect(page.getByTestId('camera-recording')).toHaveCount(2);

  // play and delete one in the player
  await page.getByTestId('camera-recording').first().click();
  await expect(page.getByTestId('recording-screen')).toBeVisible();
  const width = await page.locator('video[data-testid="recording-video"]').evaluate(async (v: HTMLVideoElement) => {
    if (v.readyState < 1) await new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true }));
    return v.videoWidth;
  });
  expect(width).toBeGreaterThan(0);
  page.once('dialog', (d) => d.accept());
  await page.getByTestId('recording-delete').click();
  await expect(page.getByTestId('camera-group-count')).toHaveText('1/2');

  // and the other one straight from the list
  page.once('dialog', (d) => d.accept());
  await page.getByTestId('camera-recording-delete').click();
  await expect(page.getByTestId('camera-recording')).toHaveCount(0);
});

test('real pose model loads from the app and runs on the camera image', async ({ page }) => {
  await completeOnboarding(page);
  await page.goto('/camera/live?item=squat');
  await expect(page.getByTestId('live-screen')).toBeVisible();
  // model + runtime come from /mediapipe in the app; the fake camera shows no person
  await expect(page.getByTestId('live-loading')).toHaveCount(0, { timeout: 60_000 });
  await expect(page.getByTestId('live-status')).toContainText('Nicht erkannt', { timeout: 20_000 });
  await expect(page.getByTestId('live-cue')).toContainText('Ganzen Körper ins Bild');
});

test('form check from an active workout writes the reps into the next set', async ({ page }) => {
  await mockSquats(page);
  await completeOnboarding(page);
  await page.getByTestId('tab-training').click();
  await page.getByTestId('start-empty-workout').click();
  await page.getByTestId('add-exercise').click();
  await page.getByTestId('exercise-search').fill('Kniebeuge');
  await page.getByTestId('exercise-item-squat').click();
  await page.getByTestId('formcheck-squat').click();
  await expect(page.getByTestId('live-reps')).toHaveText('3', { timeout: 25_000 });
  await page.getByTestId('live-finish').click();
  await page.getByTestId('summary-apply').click();
  await expect(page.getByTestId('active-workout')).toBeVisible();
  await expect(page.locator('[data-testid^="reps-"]').first()).toHaveValue('3');
});

test('every exercise has a form check: own exercises first, search, plank counts seconds', async ({ page }) => {
  await completeOnboarding(page);
  await page.getByTestId('tab-training').click();
  await page.getByTestId('start-empty-workout').click();
  await page.getByTestId('add-exercise').click();
  await page.getByTestId('exercise-search').fill('Face');
  await page.getByTestId('exercise-item-face-pull').click();
  // camera button now exists for every exercise, not only the classic lifts
  await expect(page.getByTestId('formcheck-face-pull')).toBeVisible();
  await page.getByTestId('formcheck-face-pull').click();
  await expect(page.getByTestId('live-exercise')).toContainText('Face Pull');

  // picker: free mode, own exercises, search over the whole catalog
  await page.getByTestId('live-exercise').click();
  await expect(page.getByTestId('live-pick-free')).toBeVisible();
  await expect(page.getByTestId('live-pick-mine-face-pull')).toBeVisible();
  await page.getByTestId('live-pick-search').fill('unterarmstütz');
  await page.getByTestId('live-pick-plank').click();
  await expect(page.getByTestId('live-exercise')).toContainText('Unterarmstütz');
  await expect(page.getByText('Sekunden gehalten')).toBeVisible();

  await page.getByTestId('live-exercise').click();
  await page.getByTestId('live-pick-search').fill('xyz gibt es nicht');
  await expect(page.getByText('Nichts gefunden')).toBeVisible();
  await page.getByTestId('live-pick-search').fill('');
  await page.getByTestId('live-pick-free').click();
  await expect(page.getByTestId('live-exercise')).toContainText('Freier Modus');
  await expect(page.getByTestId('live-tap-hint')).toBeVisible();
});

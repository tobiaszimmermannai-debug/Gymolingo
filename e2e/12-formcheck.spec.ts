import { expect, test } from '@playwright/test';
import { completeOnboarding, mockSquats } from './helpers';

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
  await expect(page.getByTestId('summary-sheet')).toContainText('Wdh.');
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

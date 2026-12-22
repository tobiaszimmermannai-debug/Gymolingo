import { expect, test } from '@playwright/test';
import { completeOnboarding, mockSquats, seedPrefs } from './helpers';

test.use({
  permissions: ['camera'],
  launchOptions: {
    executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
});

test('slower reps: the coach guesses what is left and the workout gets the RIR', async ({ page }) => {
  await mockSquats(page, [1600, 1600, 1600, 2600, 3200, 3600]);
  await completeOnboarding(page);
  await page.getByTestId('tab-training').click();
  await page.getByTestId('start-empty-workout').click();
  await page.getByTestId('add-exercise').click();
  await page.getByTestId('exercise-search').fill('Kniebeuge');
  await page.getByTestId('exercise-item-squat').click();
  await page.getByTestId('formcheck-squat').click();
  await expect(page.getByTestId('live-toast')).toContainText('Satz beenden', { timeout: 40_000 });
  await expect(page.getByTestId('live-fatigue')).toBeVisible();
  await expect(page.getByTestId('live-reps')).toHaveText('6', { timeout: 10_000 });
  await page.getByTestId('live-finish').click();
  await expect(page.getByTestId('summary-fatigue')).toContainText('langsamer');
  await page.getByTestId('summary-apply').click();
  await expect(page.getByTestId('active-workout')).toBeVisible();
  await expect(page.locator('[data-testid^="reps-"]').first()).toHaveValue('6');
  await expect(page.locator('[data-testid^="rir-"]').first()).toContainText(/[012]/);
});

test('technique history over several days and two recordings side by side', async ({ page }) => {
  await mockSquats(page);
  await completeOnboarding(page);
  const entry = (daysAgo: number, good: number, bad: number) => ({ id: `t${daysAgo}`, at: new Date(Date.now() - daysAgo * 86_400_000).toISOString(), item: 'squat', label: 'Kniebeuge', exercise: 'squat', good, ok: 0, bad, cues: bad ? { 'Tiefer gehen': bad } : {} });
  await seedPrefs(page, { technique: [entry(9, 4, 6), entry(4, 6, 4)], formCheck: { startDelay: 0 } });

  await page.goto('/camera/live?item=squat');
  // two recordings of the same exercise; reps are logged when a recording stops or the set ends, never twice
  await expect(page.getByTestId('live-reps')).toHaveText('1', { timeout: 20_000 });
  for (let i = 0; i < 2; i++) {
    await page.getByTestId('live-record').click();
    await expect(page.getByTestId('live-record-time')).toContainText('0:0', { timeout: 4000 });
    await page.waitForTimeout(8200);
    await page.getByTestId('live-record').click();
    await expect(page.getByTestId('live-toast')).toContainText('Aufnahme gespeichert');
    await expect(page.getByTestId('live-toast')).toHaveCount(0, { timeout: 6000 });
  }
  await page.getByTestId('live-finish').click();
  await page.getByTestId('summary-done').click();

  await page.goto('/camera');
  await expect(page.getByTestId('technique-squat')).toContainText('100 %');
  await page.getByTestId('technique-squat').click();
  await expect(page.getByTestId('technique-pct')).toHaveText('100 %');
  await expect(page.getByTestId('technique-detail')).toContainText(/\d+ Punkte besser/);
  await expect(page.getByTestId('technique-cue')).toHaveText('Tiefer gehen');
  await expect(page.getByTestId('technique-chart')).toBeVisible();
  await expect(page.getByTestId('technique-detail')).toContainText('4 Sätze');

  await page.getByTestId('technique-compare').click();
  await expect(page.getByTestId('compare-screen')).toBeVisible();
  const a = page.locator('video[data-testid="compare-video-a"]');
  const b = page.locator('video[data-testid="compare-video-b"]');
  const time = (v: typeof a) => v.evaluate((x: HTMLVideoElement) => x.currentTime);
  await expect.poll(() => a.evaluate((x: HTMLVideoElement) => x.readyState)).toBeGreaterThan(1);
  await expect.poll(() => b.evaluate((x: HTMLVideoElement) => x.readyState)).toBeGreaterThan(1);
  const [a0, b0] = [await time(a), await time(b)];
  await page.getByTestId('compare-play').click();
  await page.waitForTimeout(900);
  const [a1, b1] = [await time(a), await time(b)];
  expect(a1).toBeGreaterThan(a0 + 0.3);
  expect(b1).toBeGreaterThan(b0 + 0.3);
  // both run in step
  expect(Math.abs(a1 - a0 - (b1 - b0))).toBeLessThan(0.35);
  await page.getByTestId('compare-forward').click(); // pauses and steps
  await expect(page.getByTestId('compare-play')).toContainText('Abspielen');
  await page.getByTestId('compare-restart').click();
  await expect.poll(() => time(a)).toBeCloseTo(a0, 0);
});

import { expect, test, type Page } from '@playwright/test';
import { completeOnboarding } from './helpers';

const startUpperA = async (page: Page) => {
  // through the app, the plan was created a moment ago
  const tab = page.getByTestId('tab-training');
  if (!(await tab.isVisible())) await page.goto('/');
  await tab.click();
  await page.getByTestId('start-day-Oberkörper A').click();
  await expect(page.getByTestId('active-workout')).toBeVisible();
};
const order = (page: Page) => page.locator('[data-testid^="exercise-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.replace('exercise-', '')));
const rows = (page: Page, id: string) => page.getByTestId(`exercise-${id}`).locator('[data-testid^="set-row-"]');
const setId = async (page: Page, ex: string, i: number) => (await rows(page, ex).nth(i).getAttribute('data-testid'))!.replace('set-row-', '');

test('warm-up sets, machine taken: other exercise in the meantime or a replacement', async ({ page }) => {
  await completeOnboarding(page);
  await startUpperA(page);
  expect((await order(page))[0]).toBe('bench-press');

  // warm-up sets follow from the working weight
  await page.getByTestId(`weight-${await setId(page, 'bench-press', 0)}`).fill('80');
  await page.getByTestId(`reps-${await setId(page, 'bench-press', 0)}`).fill('8');
  await expect(page.getByTestId('warmup-bench-press')).toContainText('Aufwärmen: 20 kg');
  await page.getByTestId('apply-warmup-bench-press').click();
  await expect(page.getByTestId('warmup-bench-press')).toHaveCount(0);
  const n = await rows(page, 'bench-press').count();
  expect(n).toBeGreaterThan(4);
  // they come first and do not count as working sets
  await expect(page.getByTestId(`weight-${await setId(page, 'bench-press', 0)}`)).toHaveValue('20');
  await expect(page.getByTestId(`weight-${await setId(page, 'bench-press', n - 3)}`)).toHaveValue('80');

  // bench taken: something from today first (other muscles come first in the list)
  await page.getByTestId('busy-bench-press').click();
  const sheet = page.getByTestId('busy-sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('[data-testid^="meantime-"]').first()).toContainText('Heute dran, andere Muskeln');
  await page.getByTestId('meantime-barbell-row').click();
  await expect(sheet).toHaveCount(0);
  await expect.poll(async () => (await order(page)).slice(0, 2)).toEqual(['barbell-row', 'bench-press']);

  // or an exercise of another plan day
  await page.getByTestId('busy-bench-press').click();
  const other = sheet.locator('[data-testid^="meantime-"]', { hasText: 'Aus „' }).first();
  const otherId = (await other.getAttribute('data-testid'))!.replace('meantime-', '');
  await other.click();
  await expect.poll(async () => (await order(page)).slice(0, 3)).toEqual(['barbell-row', otherId, 'bench-press']);

  // or replace it, with a start weight
  await page.getByTestId('busy-bench-press').click();
  await expect(page.getByTestId('replace-db-bench-press')).toContainText('Start mit etwa');
  await page.getByTestId('replace-db-bench-press').click();
  await expect(page.getByTestId('exercise-bench-press')).toHaveCount(0);
  await expect(rows(page, 'db-bench-press')).toHaveCount(3);
  const start = Number(await page.getByTestId(`weight-${await setId(page, 'db-bench-press', 0)}`).inputValue());
  expect(start).toBeGreaterThan(10);
  expect(start).toBeLessThan(40);
});

test('delete sets added by mistake, during the workout and afterwards', async ({ page }) => {
  await completeOnboarding(page);
  await startUpperA(page);
  const ex = 'bench-press';
  const n = await rows(page, ex).count();
  await page.getByTestId(`add-set-${ex}`).click();
  await page.getByTestId(`add-warmup-${ex}`).click();
  await expect(rows(page, ex)).toHaveCount(n + 2);

  // open sets: one tap, no question
  await page.getByTestId(`delete-sets-${ex}`).click();
  await page.getByTestId(`delete-set-${await setId(page, ex, 0)}`).click();
  await expect(rows(page, ex)).toHaveCount(n + 1);
  if (process.env.SHOT_DIR) await page.getByTestId(`exercise-${ex}`).screenshot({ path: `${process.env.SHOT_DIR}/delete-sets.png` });
  await page.getByTestId(`delete-set-${await setId(page, ex, n)}`).click();
  await expect(rows(page, ex)).toHaveCount(n);
  await page.getByTestId(`delete-sets-${ex}`).click();

  // a finished set asks first
  await page.getByTestId(`complete-${await setId(page, ex, 0)}`).click();
  await page.getByTestId(`complete-${await setId(page, ex, 1)}`).click();
  await page.getByTestId(`delete-sets-${ex}`).click();
  page.once('dialog', (d) => d.dismiss());
  await page.getByTestId(`delete-set-${await setId(page, ex, 0)}`).click();
  await expect(rows(page, ex)).toHaveCount(n);

  // the last set takes the exercise with it
  const other = (await order(page))[1]!;
  await page.getByTestId(`delete-sets-${other}`).click();
  for (let left = await rows(page, other).count(); left > 1; left--) {
    await page.getByTestId(`delete-set-${await setId(page, other, 0)}`).click();
    await expect(rows(page, other)).toHaveCount(left - 1);
  }
  page.once('dialog', (d) => d.accept());
  await page.getByTestId(`delete-set-${await setId(page, other, 0)}`).click();
  await expect(page.getByTestId(`exercise-${other}`)).toHaveCount(0);

  // afterwards in the finished workout; the only set left cannot be deleted
  page.once('dialog', (d) => d.accept());
  await page.getByTestId('finish-workout').click();
  await page.getByText('Bearbeiten', { exact: true }).click();
  const del = page.locator('[data-testid^="delete-set-"]');
  await expect(del).toHaveCount(2);
  page.once('dialog', (d) => d.accept());
  await del.first().click();
  await expect(del).toHaveCount(0);
  await expect(page.getByTestId('workout-detail').getByLabel('Gewicht', { exact: true })).toHaveCount(1);
});

test('starting asks which workout, the ones done lately first', async ({ page }) => {
  await completeOnboarding(page);
  await page.goto('/');
  await page.getByTestId('start-workout').click();
  const sheet = page.getByTestId('start-sheet');
  await expect(sheet).toContainText('Was trainierst du?');
  const choices = sheet.locator('[data-testid^="start-choice-"]:not([data-testid="start-choice-free"])');
  expect(await choices.count()).toBeGreaterThan(1);
  await expect(sheet).toContainText('Als Nächstes');
  await page.waitForTimeout(400);
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/start-sheet.png` });
  // closing starts nothing
  await page.getByTestId('start-sheet-close').click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByTestId('start-workout')).toBeVisible();
  // pick another one than planned
  await page.getByTestId('start-workout').click();
  const name = (await choices.nth(1).getAttribute('data-testid'))!.replace('start-choice-', '');
  await choices.nth(1).click();
  await expect(page.getByTestId('active-workout')).toContainText(name);
  await expect(rows(page, (await order(page))[0]!).first()).toBeVisible();
});

test('enter sets by voice, a bad day makes the next workout lighter', async ({ page }) => {
  // the browser's speech recognition
  await page.addInitScript(() => {
    const w = window as unknown as { __say: string; SpeechRecognition: unknown; webkitSpeechRecognition: unknown };
    w.__say = 'achtzig Kilo acht Wiederholungen zwei im Tank';
    class Fake {
      onresult: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      start() {
        setTimeout(() => {
          if (!w.__say) return this.onerror?.({ error: 'service-not-allowed' }), this.onend?.();
          this.onresult?.({ results: [Object.assign([{ transcript: w.__say }], { isFinal: true })] });
          this.onend?.();
        }, 50);
      }
      stop() {}
      abort() {}
    }
    w.SpeechRecognition = Fake;
    w.webkitSpeechRecognition = Fake;
  });
  await completeOnboarding(page);
  await startUpperA(page);

  const first = await setId(page, 'bench-press', 0);
  await page.getByTestId('voice-bench-press').click();
  await expect(page.getByTestId('voice-result')).toHaveText('80 kg × 8');
  await expect(page.getByTestId('voice-sheet')).toContainText('RIR 2');
  await page.getByTestId('voice-save').click();
  await expect(page.getByTestId('voice-sheet')).toHaveCount(0);
  await expect(page.getByTestId(`weight-${first}`)).toHaveValue('80');
  await expect(page.getByTestId(`reps-${first}`)).toHaveValue('8');
  await expect(page.getByTestId('rest-timer')).toBeVisible();

  // recognition refused (iPhone home screen app): type or dictate into the field
  await page.evaluate(() => ((window as unknown as { __say: string }).__say = ''));
  for (const text of ['80 mal 8', '8 Wiederholungen']) {
    await page.getByTestId('voice-bench-press').click();
    await expect(page.getByTestId('voice-hint')).toContainText('Mikrofon auf der Tastatur');
    await expect(page.getByTestId('voice-save')).toBeDisabled();
    await page.getByTestId('voice-text').fill(text);
    await expect(page.getByTestId('voice-result')).toHaveText('80 kg × 8');
    await page.getByTestId('voice-save').click();
    await expect(page.getByTestId('voice-sheet')).toHaveCount(0);
  }
  page.once('dialog', (d) => d.accept());
  await page.getByTestId('finish-workout').click();
  await expect(page.getByTestId('workout-detail')).toBeVisible();

  // next workout: normal suggestion first, then a short night and no energy
  await startUpperA(page);
  await expect(page.getByTestId('suggestion-bench-press')).toContainText('82,5 kg');
  await page.getByTestId('sleep-4').click();
  await page.getByTestId('energy-1').click();
  await expect(page.getByTestId('readiness-result')).toBeVisible();
  const text = await page.getByTestId('suggestion-bench-press').innerText();
  const kg = Number(text.match(/([\d,]+) kg/)![1].replace(',', '.'));
  expect(kg).toBeLessThan(80);
  await page.getByTestId('readiness-apply').click();
  await expect.poll(async () => Number(await page.getByTestId(`weight-${await setId(page, 'bench-press', 0)}`).inputValue())).toBe(kg);
  // back to normal
  await page.getByTestId('readiness-toggle').click();
  await expect(page.getByTestId('suggestion-bench-press')).toContainText('82,5 kg');
  // the evening check-in is still open
  await page.goto('/checkin');
  await expect(page.getByTestId('checkin-screen')).toBeVisible();
});

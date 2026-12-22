import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, test } from '@playwright/test';
import { completeOnboarding, seedPrefs } from './helpers';

/**
 * Free mode: the fake camera plays a clip of a red, textured plate that rests,
 * moves up and back down. The test taps the plate on screen like
 * a user would; the app follows it, counts the reps and grades them.
 * Clip: 2 s rest, 1.6 s up and down, looped.
 */
const clip = join(tmpdir(), 'gymolingo-plate-v2.y4m');
let ffmpeg = true;
if (!existsSync(clip)) {
  try {
    mkdirSync(tmpdir(), { recursive: true });
    const lift = "if(lt(mod(t,3.6),2),0,(1-cos(2*PI*(mod(t,3.6)-2)/1.6))/2)";
    execFileSync('ffmpeg', [
      '-loglevel', 'error', '-y',
      '-f', 'lavfi', '-i', 'color=c=0x5a5f66:s=320x240:r=30:d=7.2',
      '-f', 'lavfi', '-i', "color=c=black:s=44x44:r=30:d=7.2,geq=r='if(gt(sin(X/2.5)*sin(Y/2.5),0),250,140)':g='35':b='40'",
      '-filter_complex', `[0][1]overlay=x=138:y='170-110*${lift}'`,
      '-pix_fmt', 'yuv420p', '-t', '7.2', clip,
    ]);
  } catch {
    ffmpeg = false;
  }
}

test.use({
  permissions: ['camera'],
  launchOptions: {
    executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${clip}`],
  },
});

/** screen position of the red plate, found in a downscaled copy of the live canvas */
async function findPlate(page: import('@playwright/test').Page) {
  return page.getByTestId('live-canvas').evaluate((c: HTMLCanvasElement) => {
    const small = document.createElement('canvas');
    small.width = Math.round(c.width / 4);
    small.height = Math.round(c.height / 4);
    const ctx = small.getContext('2d')!;
    ctx.drawImage(c, 0, 0, small.width, small.height);
    const d = ctx.getImageData(0, 0, small.width, small.height).data;
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4)
      if (d[i] > 120 && d[i + 1] < 90 && d[i + 2] < 90) {
        sx += (i / 4) % small.width;
        sy += Math.floor(i / 4 / small.width);
        n++;
      }
    if (n < 10) return null;
    const r = c.getBoundingClientRect();
    return { x: r.left + ((sx / n + 0.5) * r.width) / small.width, y: r.top + ((sy / n + 0.5) * r.height) / small.height };
  });
}

test('free mode: tap the plate, the app follows it and counts the reps', async ({ page }) => {
  test.skip(!ffmpeg, 'ffmpeg missing for the test clip');
  await completeOnboarding(page);
  // no GPU in CI: the small model leaves enough time for the tracking
  await seedPrefs(page, { formCheck: { accuracy: 'lite' } });
  await page.goto('/camera/live?item=free');
  await expect(page.getByTestId('live-tap-hint')).toBeVisible({ timeout: 20_000 });

  // learn the rest position (lowest point), then tap when the plate is back there
  const ys: number[] = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 4500) {
    const p = await findPlate(page);
    if (p) ys.push(p.y);
  }
  const restY = Math.max(...ys);
  let plate: { x: number; y: number } | null = null;
  await expect
    .poll(
      async () => {
        const p = await findPlate(page);
        plate = p && Math.abs(p.y - restY) < 1 ? p : null;
        return plate !== null;
      },
      { timeout: 20_000, intervals: [50] },
    )
    .toBe(true);
  await page.mouse.click(plate!.x, plate!.y);
  await expect(page.getByTestId('live-object-state')).toHaveText('Objekt wird verfolgt');
  await expect(page.getByTestId('live-tap-hint')).toHaveCount(0);

  await expect(page.getByTestId('live-reps')).toHaveText(/^[2-9]$/, { timeout: 20_000 });
  await expect(page.getByTestId('live-rep-dots').locator('div[aria-label*="Sauber"]')).not.toHaveCount(0);

  await page.getByTestId('live-finish').click();
  await expect(page.getByTestId('summary-sheet')).toContainText('Freier Modus');
  await page.getByTestId('summary-next').click();

  // stop following: hint is back
  await page.getByTestId('live-object').click();
  await expect(page.getByTestId('live-object')).toHaveCount(0);
  await expect(page.getByTestId('live-tap-hint')).toBeVisible();
});

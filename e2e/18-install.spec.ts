import { devices, expect, test, type Page } from '@playwright/test';
import { completeOnboarding } from './helpers';

const safari = (v: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v} Mobile/15E148 Safari/604.1`;
const steps = (page: Page) => page.getByTestId(/^install-step-/);
/** every picture is loaded and shown whole (same proportions as the file, inside the card) */
const imagesLoaded = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLImageElement>('[data-testid^="install-step-"] img')].filter((i) => {
          const box = i.parentElement!.getBoundingClientRect();
          return !i.naturalWidth || box.width > window.innerWidth || Math.abs(box.height / box.width - i.naturalHeight / i.naturalWidth) > 0.02;
        }).length,
      ),
    )
    .toBe(0);

test.describe('iPhone with iOS 27', () => {
  test.use({ userAgent: safari('27.1') });

  test('welcome screen leads to the picture guide, other versions can be chosen', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 553 }); // iPhone SE in Safari: everything stays reachable
    await page.goto('/');
    await page.getByTestId('onboarding-install').click();
    await expect(page.getByTestId('install-first')).toContainText('richte dein Profil danach in der App ein');
    await expect(steps(page)).toHaveCount(6);
    await expect(page.getByTestId('install-step-1')).toContainText('Drei Striche');
    expect(await page.locator('[data-testid^="install-step-"] img').count()).toBe(6);
    await imagesLoaded(page);
    await page.getByTestId('install-ios-26').click();
    await expect(page.getByTestId('install-step-1')).toContainText('Drei Punkte');
    await expect(steps(page)).toHaveCount(5);
    await imagesLoaded(page);
    await page.getByTestId('install-ios-old').click();
    await expect(page.getByTestId('install-step-1')).toContainText('Teilen-Symbol');
    await expect(steps(page)).toHaveCount(4);
    await imagesLoaded(page);
    await page.getByTestId('back-button').click();
    await expect(page.getByTestId('onboarding-start')).toBeVisible();
  });

  test('invite link: account first, then the icon', async ({ page }) => {
    await page.goto('/invite?c=abcdef123456');
    await page.getByTestId('invite-install').click();
    await expect(page.getByTestId('install-first')).toContainText('sonst geht die Einladung verloren');
  });

  test('home hint can be hidden, guide stays in settings and on the invite screen', async ({ page }) => {
    await completeOnboarding(page);
    await page.getByTestId('install-open').click();
    await expect(page.getByTestId('install-first')).toContainText('Die App startet leer');
    await page.getByTestId('back-button').click();
    await page.getByTestId('install-hide').click();
    await expect(page.getByTestId('install-card')).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('home-screen')).toBeVisible();
    await expect(page.getByTestId('install-card')).toHaveCount(0);
    await page.getByTestId('open-settings').click();
    await page.getByTestId('settings-install').click();
    await expect(steps(page)).toHaveCount(6);
    await page.goto('/community/invite');
    await page.getByTestId('invite-guide').click();
    await expect(steps(page)).toHaveCount(6);
  });

  test('opened from the icon: no more hints', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await completeOnboarding(page);
    await expect(page.getByTestId('install-card')).toHaveCount(0);
    await page.goto('/settings');
    await expect(page.getByTestId('settings-profile')).toBeVisible();
    await expect(page.getByTestId('settings-install')).toHaveCount(0);
  });
});

test.describe('iPhone with an older Safari', () => {
  test.use({ userAgent: safari('18.5') });
  test('starts with the share icon', async ({ page }) => {
    await page.goto('/install');
    await expect(page.getByTestId('install-step-1')).toContainText('Teilen-Symbol');
  });
});

test.describe('Chrome on the iPhone', () => {
  test.use({ userAgent: safari('27.1').replace('Version/27.1', 'CriOS/153.0.0.0') });
  test('sends you to Safari and keeps the invite in the link', async ({ page, context, baseURL }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/invite?c=abcdef123456');
    await page.getByTestId('invite-install').click();
    await page.getByTestId('install-copy').click();
    await expect(page.getByTestId('install-copy')).toContainText('Link kopiert');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}/invite?c=abcdef123456`);
  });
});

test.describe('Android', () => {
  test.use({ userAgent: devices['Pixel 7'].userAgent });
  test('shows the Chrome steps and installs directly when the browser offers it', async ({ page }) => {
    await page.goto('/install');
    await expect(steps(page)).toHaveCount(3);
    await expect(page.getByTestId('install-now')).toHaveCount(0);
    await page.evaluate(() => {
      const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: async () => void ((window as any).__prompted = true),
        userChoice: Promise.resolve({ outcome: 'accepted' }),
      });
      window.dispatchEvent(e);
    });
    await page.getByTestId('install-now').click();
    await expect(page.getByTestId('install-now')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).__prompted)).toBe(true);
  });
});

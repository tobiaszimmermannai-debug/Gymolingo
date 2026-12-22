/**
 * Renders the app icon set (GYM/BDDY wordmark) with the bundled Chromium
 * (no image tooling needed): `node scripts/gen-icons.mjs`.
 */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url).pathname;
const out = `${root}apps/mobile/assets/images/`;
// Wordmark "GYM/BDDY": heavy condensed caps without vowels, set in Barlow Condensed Black (OFL).
const font = readFileSync(`${root}node_modules/@expo-google-fonts/barlow-condensed/900Black/BarlowCondensed_900Black.ttf`).toString('base64');
const CSS = `@font-face{font-family:GL;src:url(data:font/ttf;base64,${font})}`;
const BLUE = '#2E6FF2';
const WHITE = '#FFFFFF';

/** stacked mark scaled to `scale` of the canvas, centered */
function svg({ size, scale, color = WHITE, bg = null, radius = 0 }) {
  const s = scale;
  const off = (100 - 100 * (1 / s)) / 2;
  const vb = `${off} ${off} ${100 / s} ${100 / s}`;
  const t = (y, w) => `<text x="50" y="${y}" text-anchor="middle" font-family="GL" font-size="58" letter-spacing="-0.8" fill="${color}">${w}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vb}">
    ${bg ? `<rect x="${off}" y="${off}" width="${100 / s}" height="${100 / s}" rx="${radius / s}" fill="${bg}"/>` : ''}
    ${color === 'transparent' ? '' : t(45, 'GYM') + t(97, 'BDDY')}
  </svg>`;
}

const jobs = [
  ['icon.png', { size: 1024, scale: 0.6, bg: BLUE }],
  ['android-icon-foreground.png', { size: 1024, scale: 0.46 }],
  ['android-icon-background.png', { size: 1024, scale: 1, bg: BLUE, color: 'transparent' }],
  ['android-icon-monochrome.png', { size: 1024, scale: 0.46, color: WHITE }],
  ['splash-icon.png', { size: 1024, scale: 0.7, color: BLUE }],
  ['favicon.png', { size: 48, scale: 0.72, bg: BLUE, radius: 22 }],
  ['../../public/icons/gymbuddy-192.png', { size: 192, scale: 0.6, bg: BLUE }],
  ['../../public/icons/gymbuddy-512.png', { size: 512, scale: 0.6, bg: BLUE }],
  ['../../public/icons/gymbuddy-maskable-512.png', { size: 512, scale: 0.46, bg: BLUE }],
  ['../../public/icons/gymbuddy-apple-180.png', { size: 180, scale: 0.6, bg: BLUE }],
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium' }).catch(() => chromium.launch());
const page = await browser.newPage();
for (const [file, opts] of jobs) {
  await page.setViewportSize({ width: opts.size, height: opts.size });
  await page.setContent(`<html><head><style>${CSS}</style></head><body style="margin:0;background:transparent">${svg(opts)}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('svg').screenshot({ path: out + file, omitBackground: true });
  console.log('wrote', file);
}
await browser.close();

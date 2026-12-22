/**
 * Draws the pictures of the "Als App aufs Handy" guide (apps/mobile/assets/images/install/*.webp).
 * They are redrawn phone screens (no real screenshots) around the real start page and icon.
 *
 *   npm run build:web:test && node scripts/serve-web.mjs apps/mobile/dist 8099 &
 *   node scripts/install-guide-images.mjs
 */
import fs from 'node:fs';
import { chromium, devices } from '@playwright/test';
import { completeOnboarding } from '../e2e/helpers.ts';

const OUT = 'apps/mobile/assets/images/install/';
const FONT = 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/';
const glyphs = JSON.parse(fs.readFileSync(`${FONT}glyphmaps/Ionicons.json`, 'utf8'));
const data = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
const ic = (name, size = 22, color = '#111') => {
  if (!glyphs[name]) throw new Error(`unknown icon ${name}`);
  return `<i style="font-size:${size}px;color:${color}">&#${glyphs[name]};</i>`;
};

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium' });
const { defaultBrowserType: _, ...iphone } = devices['iPhone 13'];
const ctx = await browser.newContext({ ...iphone, baseURL: 'http://localhost:8099', locale: 'de-DE', serviceWorkers: 'block' });
const app = await ctx.newPage();
await completeOnboarding(app);
const hide = app.getByTestId('install-hide');
if (await hide.count()) await hide.click();
await app.waitForTimeout(800);
const home = `data:image/png;base64,${(await app.screenshot()).toString('base64')}`;
await ctx.close();

const icon = data('apps/mobile/public/icons/gymbuddy-apple-180.png', 'image/png');
const HOST = 'tobiaszimmermannai-debug.github.io';
const status = `<div class="status"><b>09:41</b><span>${ic('cellular', 15, '#fff')}${ic('wifi', 16, '#fff')}${ic('battery-full', 21, '#fff')}</span></div>`;
const site = `<img class="app" src="${home}"><div class="under"></div>`;
const row = (i, text, ring) => `<div class="row ${ring ? 'ring' : ''}">${i}<span>${text}</span></div>`;
const plus = '<svg width="21" height="21" viewBox="0 0 21 21" fill="none" stroke="#111" stroke-width="1.7" stroke-linecap="round"><rect x="1.5" y="1.5" width="18" height="18" rx="4.5"/><path d="M10.5 6v9M6 10.5h9"/></svg>';
const lines = '<svg width="22" height="18" viewBox="0 0 22 18"><path d="M1 2h20M1 9h20M1 16h13" stroke="#222" stroke-width="2.4" stroke-linecap="round"/></svg>';
const bar27 = (ring) => `<div class="bar"><span class="btn ${ring ? 'ring' : ''}">${lines}</span><span class="url">${HOST}</span><span class="btn">${ic('reload', 19, '#333')}</span></div>`;
const bar26 = (ring) => `<div class="split"><span class="round">${ic('chevron-back', 22, '#222')}</span><div class="bar"><span class="url" style="padding-left:16px">${HOST}</span><span class="btn">${ic('reload', 18, '#333')}</span></div><span class="round ${ring ? 'ring' : ''}">${ic('ellipsis-horizontal', 24, '#222')}</span></div>`;
const barOld = `<div class="old"><div class="field"><span class="url">${HOST}</span></div><div class="tools">${ic('chevron-back', 26, '#0A7AFF')}${ic('chevron-forward', 26, '#b9bbc2')}<span class="ring">${ic('share-outline', 26, '#0A7AFF')}</span>${ic('book-outline', 25, '#0A7AFF')}${ic('copy-outline', 25, '#0A7AFF')}</div></div>`;
const menu = (side) => `<div class="pop" style="${side}:14px">${row(ic('share-outline'), 'Teilen', true)}${row(ic('bookmark-outline', 21), 'Zu Lesezeichen hinzufügen')}${row(ic('book-outline', 21), 'Lesezeichen hinzufügen zu …')}</div>`;
const head = `<div class="head"><img src="${icon}"><div><b>Gymbuddy</b><small>${HOST}</small></div><span class="x">${ic('close')}</span></div>`;
const circle = (i, text, ring) => `<div class="${ring ? 'ring' : ''}"><span>${ic(i, 23)}</span><small>${text}</small></div>`;
const circles = (more) =>
  `<div class="circles">${circle('copy-outline', 'Kopieren')}${circle('bookmark-outline', 'Zu Lese&shy;zeichen hinzufügen')}${circle('glasses-outline', 'Zur Leseliste hinzufügen')}${more ? circle('chevron-down', 'Mehr anzeigen', true) : circle('chevron-up', 'Weniger anzeigen')}</div>`;
const target = row(plus, 'Zum Home-Bildschirm', true);
const nameRow = `<div class="name"><img src="${icon}"><div><p>Gymbuddy</p><small>https://${HOST}</small></div></div>`;

/** cut: which end of the phone is visible */
const SHOTS = [
  { name: 'safari-27', cut: 'bottom', h: 230, html: site + bar27(true) },
  { name: 'menu-27', cut: 'bottom', h: 300, html: site + menu('left') + bar27(false) },
  { name: 'more-27', cut: 'bottom', h: 268, html: `${site}<div class="dim"></div><div class="sheet">${head}${circles(true)}</div>` },
  { name: 'list-27', cut: 'bottom', h: 356, html: `<div class="sheet">${circles(false)}<div class="group">${row(ic('book-outline', 21), 'Lesezeichen hinzufügen zu …')}${row(ic('search-outline', 21), 'Auf der Seite suchen')}${target}</div></div>` },
  { name: 'safari-26', cut: 'bottom', h: 230, html: site + bar26(true) },
  { name: 'menu-26', cut: 'bottom', h: 300, html: site + menu('right') + bar26(false) },
  { name: 'safari-old', cut: 'bottom', h: 240, html: site + barOld },
  { name: 'list-old', cut: 'bottom', h: 296, html: `<div class="sheet"><div class="group">${row(ic('glasses-outline', 21), 'Zur Leseliste hinzufügen')}${row(ic('book-outline', 21), 'Lesezeichen hinzufügen')}${row(ic('search-outline', 21), 'Auf der Seite suchen')}${target}</div></div>` },
  { name: 'add', cut: 'top', h: 296, html: `${status}<div class="sheet add"><div class="top"><span class="x">${ic('close')}</span><b>Zum Home-Bild…</b><span class="blue ring">Hinzufügen</span></div>${nameRow}<div class="switch"><span>Als Web-App öffnen</span><u></u></div></div>` },
  { name: 'add-old', cut: 'top', h: 240, html: `${status}<div class="sheet add"><div class="top flat"><span>Abbrechen</span><b>Zum Home-Bild…</b><span class="ring">Hinzufügen</span></div>${nameRow}</div>` },
  { name: 'done', cut: 'top', h: 268, wall: true, html: `${status}<div class="grid">${Array.from({ length: 8 }, (_v, i) => (i === 5 ? `<div><span class="ring"><img src="${icon}"></span><small>Gymbuddy</small></div>` : '<div><span></span></div>')).join('')}</div>` },
];

const css = `
@font-face{font-family:Ion;src:url(${data(`${FONT}Fonts/Ionicons.ttf`, 'font/ttf')})}
*{box-sizing:border-box;margin:0}html,body{background:transparent}body{font-family:Inter,sans-serif;color:#111;width:378px}
i{font-family:Ion;font-style:normal;line-height:1;display:inline-block}
.shot{width:378px;overflow:hidden;position:relative;margin-bottom:20px}
.phone{position:absolute;left:0;right:0;height:760px;border-radius:54px;background:#3A3B42;padding:8px}
.top-cut .phone{top:0}.bottom-cut .phone{bottom:0}
.scr{position:relative;height:100%;border-radius:46px;overflow:hidden;background:#0E0F11}.wall{background:linear-gradient(170deg,#4a6fa5,#27364f 60%)}
.status{position:absolute;z-index:3;top:0;left:0;right:0;height:52px;display:flex;justify-content:space-between;align-items:center;padding:8px 28px 0 38px;font-size:16px;color:#fff}.status span{display:flex;gap:6px;align-items:center}
.app{position:absolute;top:52px;left:0;width:100%}.under{position:absolute;left:0;right:0;bottom:0;height:148px;background:#0E0F11}
.bar{position:absolute;left:14px;right:14px;bottom:26px;height:56px;border-radius:28px;background:#f7f7f9;display:flex;align-items:center;padding:0 6px;gap:4px;z-index:3}
.split{position:absolute;left:14px;right:14px;bottom:26px;display:flex;gap:8px;align-items:center;z-index:3}.split .bar{position:static;flex:1;min-width:0}
.round{flex:none;width:56px;height:56px;border-radius:28px;background:#f7f7f9;display:grid;place-items:center}
.btn{flex:none;width:52px;height:44px;display:grid;place-items:center}
.url{flex:1;min-width:0;text-align:center;font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.old{position:absolute;left:0;right:0;bottom:0;height:152px;background:#f1f1f5;padding:12px 16px;z-index:3}.field{height:46px;border-radius:13px;background:#fff;display:flex;align-items:center;padding:0 14px}.tools{display:flex;justify-content:space-between;align-items:center;padding:16px 8px 0}.tools span{display:grid;padding:3px 6px}
.ring{position:relative}.ring:after{content:"";position:absolute;inset:-3px;border:4px solid #FF3B30;border-radius:18px}.btn.ring:after{border-radius:26px}.round.ring:after{border-radius:32px;inset:-4px}.tools .ring:after{border-radius:14px;inset:-6px}
.pop{position:absolute;z-index:4;bottom:92px;width:318px;border-radius:28px;background:#f3f4f7;padding:12px 10px}
.row{display:flex;align-items:center;gap:14px;padding:12px 14px;font-size:16.5px;height:50px;white-space:nowrap}.row>i,.row>svg{flex:none;width:24px;text-align:center}
.dim{position:absolute;inset:0;background:rgba(0,0,0,.45);z-index:2}
.sheet{position:absolute;z-index:4;left:0;right:0;bottom:0;background:#fff;border-radius:34px 34px 0 0;padding:20px 16px 30px}
.head{display:flex;gap:12px;align-items:center;padding-bottom:16px;border-bottom:1px solid #e4e5ea;margin-bottom:18px}.head img{width:52px;border-radius:12px}.head b{font-size:16px;display:block}.head small{color:#777a83;font-size:12.5px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.head div{flex:1;min-width:0}
.x{width:42px;height:42px;border-radius:21px;background:#ececf0;display:grid;place-items:center;flex:none}
.circles{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}.circles div{padding:5px 0 6px}.circles div>span{width:56px;height:56px;border-radius:28px;background:#ececf0;display:grid;place-items:center;margin:0 auto 7px}.circles small{font-size:12px;line-height:15px;display:block}
.group{margin-top:14px;background:#ececf0;border-radius:24px;padding:4px}.group .row+.row{border-top:1px solid #d5d6dc}.group .row.ring{border-color:transparent}
.add{top:58px;background:#f1f1f6;padding:16px 0}.top{display:flex;align-items:center;gap:10px;padding:0 14px 16px}.top b{flex:1;font-size:17px;white-space:nowrap}.blue{background:#0A7AFF;color:#fff;border-radius:24px;padding:12px 16px;font-weight:600;font-size:16px}.blue.ring:after{border-radius:28px;inset:-6px}
.flat{color:#0A7AFF;font-size:15px;padding:4px 20px 18px;gap:14px}.flat b{text-align:center;color:#111;font-size:15px}.flat .ring{font-weight:600}.flat .ring:after{border-radius:14px;inset:-8px}
.name{display:flex;gap:14px;align-items:center;background:#fff;padding:12px 18px}.name img{width:58px;border-radius:13px}.name p{font-size:17px;padding-bottom:8px;border-bottom:1px solid #e4e5ea;margin-bottom:8px}.name div{flex:1;min-width:0}.name small{display:block;color:#8d9099;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.switch{margin-top:16px;background:#fff;display:flex;justify-content:space-between;align-items:center;padding:13px 18px;font-size:16.5px}.switch u{width:60px;height:30px;border-radius:15px;background:#34C759;position:relative}.switch u:after{content:"";position:absolute;right:3px;top:3px;width:34px;height:24px;border-radius:12px;background:#fff}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:24px 0;padding:74px 14px 0;justify-items:center}.grid div{width:80px;display:flex;flex-direction:column;align-items:center}.grid span{display:block;width:62px;height:62px;border-radius:15px;background:rgba(255,255,255,.17)}.grid img{width:62px;border-radius:15px;display:block}.grid small{color:#fff;font-size:12.5px;margin-top:12px}.grid .ring:after{inset:-7px;border-radius:21px}`;

const page = await browser.newPage({ viewport: { width: 378, height: 900 }, deviceScaleFactor: 2 });
await page.setContent(
  `<html lang="de"><style>${css}</style><body>${SHOTS.map((s) => `<div class="shot ${s.cut}-cut" id="${s.name}" style="height:${s.h}px"><div class="phone"><div class="scr ${s.wall ? 'wall' : ''}">${s.html}</div></div></div>`).join('')}</body></html>`,
);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
fs.mkdirSync(OUT, { recursive: true });
for (const s of SHOTS) {
  const png = (await page.locator(`#${s.name}`).screenshot({ omitBackground: true })).toString('base64');
  const webp = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.86).split(',')[1];
  }, png);
  fs.writeFileSync(`${OUT}${s.name}.webp`, Buffer.from(webp, 'base64'));
}
await browser.close();

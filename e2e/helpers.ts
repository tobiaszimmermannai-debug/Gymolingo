import { expect, type Page } from '@playwright/test';

export async function completeOnboarding(page: Page, opts: { name?: string; goal?: string } = {}) {
  await page.goto('/');
  await page.getByTestId('onboarding-start').click();
  await page.getByTestId('input-name').fill(opts.name ?? 'Alex');
  await page.getByTestId('input-age').fill('30');
  await page.getByTestId('input-height').fill('180');
  await page.getByTestId('input-weight').fill('85');
  await page.getByTestId('onboarding-next').click(); // → experience
  await page.getByTestId('exp-intermediate').click();
  await page.getByTestId('onboarding-next').click(); // → goal
  await page.getByTestId(`goal-${opts.goal ?? 'fat_loss'}`).click();
  await page.getByTestId('onboarding-next').click(); // → training
  await page.getByTestId('days-4').click();
  await page.getByTestId('onboarding-next').click(); // → activity
  await page.getByTestId('activity-moderate').click();
  await page.getByTestId('onboarding-next').click(); // → diet
  await page.getByTestId('onboarding-next').click(); // → targets
  await expect(page.getByTestId('target-kcal')).toContainText('kcal');
  await page.getByTestId('onboarding-next').click(); // → plan
  await page.getByTestId('onboarding-next').click(); // → reminders
  await page.getByTestId('reminders-toggle').click(); // disable notifications in tests
  await page.getByTestId('onboarding-finish').click();
  await expect(page.getByTestId('home-screen')).toBeVisible();
}

/** width/height from a JPEG's SOF marker */
export function jpegSize(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i < buf.length) {
    const marker = buf.readUInt16BE(i);
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xffc0 && marker <= 0xffc3) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error('no SOF marker');
}

/** flash503 / all503: Google's "high demand" overload for Flash only / for every model */
type Mode = 'ok' | 'daily429' | 'flash503' | 'all503';
/** what "Google" sees in the fridge; without photos: one more dish */
function fridgeAnswer(photos: boolean): object {
  const dish = (name: string, ingredients: Record<string, number>, steps: string, meals = ['lunch', 'dinner']) => ({ name, meals, steps, ingredients: Object.entries(ingredients).map(([key, grams]) => ({ key, grams })) });
  if (!photos) return { dishes: [dish('Skyr-Dip mit Paprika', { skyr: 250, paprika: 150 }, 'Skyr würzen und Paprika dazu dippen.')], note: '' };
  return {
    foods: [
      { key: 'haehnchenbrust', name: 'Hähnchenbrust', grams: 400 },
      { key: 'paprika', name: 'Paprika', grams: 300 },
      { key: 'skyr', name: 'Skyr', grams: 450 },
      { key: 'ei', name: 'Eier', grams: 330 },
      { key: 'zucchini', name: 'Zucchini', grams: 250 },
      { key: 'ajvar', name: 'Ajvar', grams: 180, kcal_100: 85, protein_100: 1.5, carbs_100: 8, fat_100: 5, diet: 'vegan', allergens: [] },
    ],
    dishes: [
      dish('Hähnchenpfanne mit Ajvar-Reis', { haehnchenbrust: 180, paprika: 150, ajvar: 40, reis: 70, olivenoel: 5 }, 'Hähnchen und Paprika scharf anbraten. Ajvar einrühren und mit dem Reis servieren.'),
      dish('Zucchini-Omelett', { ei: 165, zucchini: 250, olivenoel: 5 }, 'Zucchini anbraten, verquirlte Eier dazugeben und stocken lassen.', ['breakfast', 'dinner']),
      dish('Nudeln mit Hähnchen und Zucchini', { nudeln: 80, haehnchenbrust: 150, zucchini: 125, olivenoel: 10 }, 'Nudeln kochen. Hähnchen und Zucchini braten und alles vermengen.'),
      dish('Lachs mit Reis', { lachs: 125, reis: 75 }, 'Lachs braten.'),
    ],
    note: '',
  };
}
/** Simulates the Gemini REST API (key validation + generateContent) for a page. */
export async function mockGemini(page: Page) {
  const state = { fridge: fridgeAnswer, mode: 'ok' as Mode, calls: [] as { url: string; key: string | undefined; body: any }[] };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const key = req.headers()['x-goog-api-key'];
    if (req.method() === 'GET') {
      if (key?.startsWith('AIzaBAD')) return route.fulfill({ status: 400, headers: cors, json: { error: { code: 400, message: 'API key not valid.' } } });
      return route.fulfill({ status: 200, headers: cors, json: { name: 'models/gemini-flash-lite-latest' } });
    }
    const body = req.postDataJSON();
    state.calls.push({ url: req.url(), key, body });
    if (state.mode === 'daily429')
      return route.fulfill({ status: 429, headers: cors, json: { error: { code: 429, status: 'RESOURCE_EXHAUSTED', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } } });
    if (state.mode === 'all503' || (state.mode === 'flash503' && req.url().includes('/gemini-flash-latest:')))
      return route.fulfill({ status: 503, headers: cors, json: { error: { code: 503, status: 'UNAVAILABLE', message: 'This model is currently experiencing high demand. Please try again later.' } } });
    const props = body.generationConfig?.responseJsonSchema?.properties ?? {};
    let text = 'KI-Antwort: Heute steht Oberkörper A an.';
    if (props.body_fat_pct) text = JSON.stringify({ usable: true, body_fat_pct: 17.2, range_low: 15, range_high: 19.5, confidence: 'medium', cues: 'Leichte Bauchdefinition sichtbar.', photo_tips: 'Gleiches Licht und Abstand.' });
    if (props.items) text = JSON.stringify({ items: [{ name: 'Spaghetti Bolognese', grams: 350, kcal: 520, protein_g: 24, carbs_g: 68, fat_g: 16, confidence: 'medium' }], note: 'Portion geschätzt.' });
    if (props.dishes) text = JSON.stringify(state.fridge(!!props.foods));
    if (props.sections) text = JSON.stringify({ sections: Array.from({ length: 7 }, (_, i) => ({ heading: `${i + 1}. KI-Abschnitt`, body: 'Text' })) });
    await route.fulfill({ status: 200, headers: cors, json: { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }], modelVersion: 'mock' } });
  });
  return state;
}

/** side-view squats, 2 s per rep (or the given durations in ms, then standing still) after 1.2 s standing still; mode via window.__squatMode ('good' | 'shallow' | 'stand') */
export async function mockSquats(page: Page, periods: number[] = []) {
  await page.addInitScript((periods: number[]) => {
    const w = window as unknown as { __squatMode: string; __gymolingoPoseMock: (t: number) => unknown };
    w.__squatMode = 'good';
    let t0: number | null = null;
    const D = Math.PI / 180;
    const aspect = 640 / 480;
    w.__gymolingoPoseMock = (t: number) => {
      t0 ??= t;
      const el = t - t0;
      let phase = ((el - 1200) % 2000) / 2000;
      if (periods.length) {
        let left = el - 1200;
        const i = periods.findIndex((p) => (left < p ? true : ((left -= p), false)));
        phase = i < 0 ? 0 : left / periods[i];
      }
      const k = el < 1200 || w.__squatMode === 'stand' ? 0 : (1 - Math.cos(2 * Math.PI * phase)) / 2;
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
  }, periods);
}

/** Merges values into the stored settings of this device and reloads. */
export async function seedPrefs(page: Page, patch: Record<string, unknown>) {
  await page.evaluate(
    (patch) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('gymolingo', 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          const store = tx.objectStore('kv');
          const get = store.get('gl:meta');
          get.onsuccess = () => {
            const meta = JSON.parse(get.result);
            meta.prefs = { ...meta.prefs, ...patch };
            store.put(JSON.stringify(meta), 'gl:meta');
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    patch,
  );
  await page.reload();
}

import { expect, test } from '@playwright/test';
import { completeOnboarding, jpegSize, mockGemini, seedPrefs } from './helpers';

test('fridge photo: foods are recognised, dishes fit and follow every correction, one tap logs', async ({ page }) => {
  const google = await mockGemini(page);
  await completeOnboarding(page);

  // without a key the way to it is shown
  await page.goto('/nutrition/ideas?meal=dinner');
  await page.getByTestId('ideas-fridge').click();
  await expect(page.getByTestId('fridge-unavailable')).toContainText('Gemini-Schlüssel');
  await seedPrefs(page, { geminiKey: 'AQ.Ab8RN6FridgeTestKey-0000000.fr01' });

  await expect(page.getByTestId('fridge-scan')).toBeDisabled();
  await page.setViewportSize({ width: 1400, height: 1800 });
  const big = await page.screenshot({ type: 'jpeg', quality: 60 });
  await page.setViewportSize({ width: 390, height: 844 });
  const pick = async (files: number) => {
    const chooser = page.waitForEvent('filechooser');
    await page.getByTestId('fridge-gallery').click();
    await (await chooser).setFiles(Array.from({ length: files }, (_, i) => ({ name: `fridge${i}.jpg`, mimeType: 'image/jpeg', buffer: big })));
  };
  // one more thing that is always at home
  await page.getByTestId('fridge-pantry').click();
  await page.getByTestId('pantry-haferflocken').click();
  await page.getByTestId('pantry-sheet-close').click();
  await expect(page.getByTestId('fridge-pantry')).toContainText('Haferflocken');
  await pick(2);
  await expect(page.getByTestId('fridge-photo')).toHaveCount(2);

  // nothing recognised → clear message, photos stay
  const see = google.fridge;
  google.fridge = () => ({ foods: [], dishes: [], note: '' });
  await page.getByTestId('fridge-scan').click();
  await expect(page.getByTestId('fridge-message')).toContainText('keine Lebensmittel');
  await expect(page.getByTestId('fridge-photo')).toHaveCount(2);
  google.fridge = see;

  await page.getByTestId('fridge-scan').click();
  const pan = page.getByTestId('idea-hahnchenpfanne-mit-ajvar-reis').or(page.getByTestId('idea-haehnchenpfanne-mit-ajvar-reis'));
  await expect(pan).toContainText('Ajvar einrühren');
  await expect(page.getByTestId('fridge-screen')).not.toContainText('Lachs mit Reis'); // no salmon there
  const sent = google.calls.at(-1)!.body.contents[0].parts;
  const images = sent.filter((p: any) => p.inlineData).map((p: any) => jpegSize(Buffer.from(p.inlineData.data, 'base64')));
  expect(images).toHaveLength(2);
  for (const i of images) expect(Math.max(i.width, i.height)).toBe(1280);
  expect(sent.at(-1).text).toContain('Vorrat: olivenoel, reis, nudeln, haferflocken');

  // corrections work without another request
  const before = google.calls.length;
  await page.getByTestId('fridge-edit').click();
  await expect(page.getByTestId('fridge-item')).toHaveCount(6);
  await page.getByTestId('fridge-item').filter({ hasText: 'Ajvar' }).getByRole('button').click();
  await expect(page.getByTestId('fridge-item')).toHaveCount(5);
  await page.getByTestId('fridge-add').fill('lachs');
  await page.getByTestId('fridge-add-0').click();
  await expect(page.getByTestId('fridge-item')).toHaveCount(6);
  await page.getByTestId('fridge-sheet').getByTestId('pantry-nudeln').click();
  await page.getByTestId('fridge-sheet-close').click();
  await expect(pan).toHaveCount(0);
  await expect(page.getByTestId('fridge-screen')).toContainText('Lachs mit Reis');
  await expect(page.getByTestId('fridge-screen')).not.toContainText('Nudeln mit Hähnchen');
  expect(google.calls.length).toBe(before);

  // other dishes: only text goes to Google
  await page.getByTestId('fridge-more').click();
  await expect(page.getByTestId('fridge-screen')).toContainText('Skyr-Dip mit Paprika');
  const text = google.calls.at(-1)!.body.contents[0].parts;
  expect(text).toHaveLength(1);
  expect(text[0].text).toContain('kenne ich schon: Hähnchenpfanne');

  // still there after a restart, a tap logs the dish
  await page.reload();
  await expect(page.getByTestId('fridge-edit')).toContainText('6 Zutaten, Foto von heute');
  await page.getByTestId('idea-log-zucchini-omelett').click();
  await expect(page.getByTestId('nutrition-screen')).toBeVisible();
  await expect(page.getByTestId('meal-dinner')).toContainText('Hühnerei');
  await expect(page.getByTestId('meal-dinner')).toContainText('Zucchini');

  // the zucchini is used up, so the dish is gone
  await page.getByTestId('open-ideas').click();
  await page.getByTestId('ideas-fridge').click();
  await expect(page.getByTestId('fridge-edit')).not.toContainText('Zucchini');
  await expect(page.getByTestId('idea-zucchini-omelett')).toHaveCount(0);
});

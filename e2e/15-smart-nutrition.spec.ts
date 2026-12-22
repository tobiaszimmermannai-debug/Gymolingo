import { expect, test } from '@playwright/test';
import { completeOnboarding } from './helpers';

test('what can I still eat: ideas fit the open calories, one tap logs the meal', async ({ page }) => {
  await completeOnboarding(page);
  await page.getByTestId('tab-nutrition').click();
  await page.getByTestId('open-ideas').click();
  await expect(page.getByTestId('ideas-screen')).toContainText('kcal');
  await page.getByTestId('ideas-meal-dinner').click();
  const ideas = page.locator('[data-testid^="idea-"]:not([data-testid^="idea-log-"]):not([data-testid^="idea-shop-"])');
  await expect(ideas).toHaveCount(5);
  await page.getByTestId('ideas-more').click();
  expect(await ideas.count()).toBeGreaterThan(5);

  const id = (await ideas.first().getAttribute('data-testid'))!.replace('idea-', '');
  await page.getByTestId(`idea-shop-${id}`).click();
  await expect(page.getByTestId(`idea-shop-${id}`)).toContainText('Auf der Liste');
  await page.getByTestId(`idea-log-${id}`).click();
  await expect(page.getByTestId('nutrition-screen')).toBeVisible();
  expect(await page.getByTestId('meal-dinner').locator('[data-testid^="entry-"]').count()).toBeGreaterThan(1);

  await page.getByTestId('open-shopping').click();
  expect(await page.getByTestId('shopping-item').count()).toBeGreaterThan(1);
});

test('shopping list: own items, recipe for several portions, last week, check off and share', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await completeOnboarding(page);
  page.on('dialog', (d) => d.accept());

  // recipe with one ingredient, for 3 portions
  await page.goto('/nutrition/recipes');
  await page.getByTestId('recipe-name').fill('Reispfanne');
  await page.getByTestId('create-recipe').click();
  await page.getByTestId('ingredient-search').fill('magerquark');
  await page.getByTestId('ingredient-result-0').click();
  await page.getByTestId('shop-more').click();
  await page.getByTestId('shop-more').click();
  await expect(page.getByTestId('recipe-editor')).toContainText('3 Portionen');
  await page.getByTestId('recipe-to-shopping').click();
  await page.getByTestId('recipe-to-shopping').click(); // "Liste ansehen"
  const items = page.getByTestId('shopping-item');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('750 g');

  await page.getByTestId('shopping-input').fill('Küchenrolle');
  await page.getByTestId('shopping-input').press('Enter');
  await expect(items).toHaveCount(2);

  // eaten this week → same food adds up, new food is added
  await page.goto('/nutrition/add?meal=breakfast');
  await page.getByTestId('food-search').fill('haferflocken');
  await page.getByTestId('food-result-0').click();
  await page.getByTestId('log-food').click();
  await expect(page.getByTestId('nutrition-screen')).toBeVisible();
  await page.getByTestId('open-shopping').click();
  await page.getByTestId('shopping-week').click();
  await expect(items).toHaveCount(3);

  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
  await page.getByTestId('shopping-share').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Küchenrolle');

  await items.filter({ hasText: 'Küchenrolle' }).click();
  await expect(page.getByTestId('shopping-screen')).toContainText('2 offen, 1 im Wagen');
  await page.getByTestId('shopping-clear-done').click();
  await expect(items).toHaveCount(2);
  // still there after a restart
  await page.reload();
  await expect(items).toHaveCount(2);
});

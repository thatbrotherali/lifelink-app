import AxeBuilder from '@axe-core/playwright';
import { expect, firstRun, test } from './helpers';

test('headlines by region, and nothing leaves until the member chooses', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/news');
  const list = page.locator('.news-list li');
  await expect(list.first()).toBeVisible();
  const all = await list.count();
  expect(all).toBeGreaterThan(20);
  await page.getByRole('radio', { name: 'Africa' }).check({ force: true });
  expect(await list.count()).toBeLessThan(all);
  await page.getByRole('link', { name: /Zambia/ }).click();
  // Honest about how little LifeLink knows, with other headlines, and the way to the story within reach at once.
  await expect(page.getByText('LifeLink has the headline only.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Other headlines' }).getByRole('link').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Read it at Mongabay' })).toBeInViewport();
  await page.getByRole('button', { name: 'Say what you think' }).click();
  await expect(page.getByLabel('I am 16 or over')).toBeVisible();
  await page.getByRole('button', { name: 'Read it at Mongabay' }).click();
  await expect(page.getByRole('dialog').getByText('news.mongabay.com')).toBeVisible();
  await page.getByRole('button', { name: 'Stay here' }).click();
  await page.getByRole('link', { name: 'News', exact: true }).first().click();
  await page.goBack();
  await page.goBack();
  await expect(page.getByRole('radio', { name: 'Africa' })).toBeChecked();
});

test('a debate: listen first, then answer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await firstRun(page);
  await page.goto('./#/news/story/practice');
  await expect(page.getByRole('tab', { name: 'Debate' })).toHaveCount(0);
  await page.getByLabel('I am 16 or over').check();
  await page.getByRole('button', { name: 'Go to the conversation' }).click();
  await page.getByRole('tab', { name: 'Debate' }).click();
  await expect(page.getByRole('heading', { name: 'Should Mill Street be closed to cars every Sunday?' })).toBeVisible();
  // For, against, not sure, for: each side in turn.
  await expect(page.locator('.news-posts:not(.news-posts--under) > .news-post > .news-post__who strong')).toHaveText(['Tessa', 'Grace', 'Pavel', 'Omar']);
  await page.getByRole('button', { name: 'Answer Grace' }).click();
  const reply = page.locator('.news-reply');
  await reply.getByLabel('What makes you think so?').fill('A marked lane could stay open for people who need it.');
  await reply.getByRole('button', { name: 'Add' }).click();
  await expect(reply.getByText('Say what you heard before you answer')).toBeVisible();
  await reply.getByLabel('What did you hear Grace say?').fill('some people cannot get there without a car.');
  await reply.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText('I heard you say: some people cannot get there without a car.')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  await page.getByRole('button', { name: 'Report Omar' }).click();
  await page.getByRole('button', { name: 'Report and hide' }).click();
  await expect(page.getByText('The air was clearly better on fair day')).toHaveCount(0);
  await page.reload();
  await page.getByRole('tab', { name: 'Debate' }).click();
  await expect(page.getByText('A marked lane could stay open for people who need it.')).toBeVisible();
});

test('says so when the headlines cannot be loaded, and tries again', async ({ page }) => {
  await page.route('**/news/latest.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await firstRun(page);
  await page.goto('./#/news');
  await expect(page.getByRole('heading', { name: 'The headlines could not be loaded' })).toBeVisible();
  await page.unroute('**/news/latest.json');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.news-list li').first()).toBeVisible();
});

test('keeps the last headlines for when there is no connection', async ({ page, context }) => {
  await firstRun(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto('./#/news');
  await expect(page.locator('.news-list li').first()).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.news-list li').first()).toBeVisible();
});

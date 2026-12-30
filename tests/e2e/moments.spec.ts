import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { firstRun } from './helpers';

const clean = async (page: import('@playwright/test').Page) => expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);

test('a moment goes from one phone to another inside a link, and the answer comes back', async ({ browser, page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (!/localhost|^data:|^blob:/.test(r.url())) outside.push(r.url()); });
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: (c: { url: string }) => { (window as unknown as { passed: string }).passed = c.url; return Promise.resolve(); } }); });
  await firstRun(page, { name: 'Rose' });
  await page.goto('./#/moments/new');
  await page.getByRole('link', { name: 'Make a list' }).click();
  await page.getByRole('button', { name: 'Family' }).click();
  await page.getByLabel(/Other people/).fill('Ben, Aisha');
  await page.getByRole('button', { name: 'Save the list' }).click();
  await expect(page.getByText('Ben, Aisha')).toBeVisible();
  await page.goto('./#/moments/new');
  await page.getByRole('button', { name: 'Check and share' }).click();
  await expect(page.getByText('Choose who it is for.')).toBeVisible();
  await page.getByLabel(/Your words/).fill('The lemons are ready');
  await page.getByLabel(/Family/).check();
  await page.getByRole('button', { name: 'Check and share' }).click();
  await expect(page.getByText('For: Ben, Aisha')).toBeVisible();
  await clean(page);
  await page.getByRole('button', { name: 'Choose how to send it' }).click();
  await expect(page.getByRole('heading', { name: 'Handed over' })).toBeVisible();
  const link = await page.evaluate(() => (window as unknown as { passed: string }).passed);
  expect(outside).toEqual([]);

  // Someone who has never used LifeLink taps it.
  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await expect(other.getByText('The lemons are ready')).toBeVisible();
  await expect(other.getByRole('link', { name: 'Set up LifeLink' })).toBeVisible();
  await firstRun(other, { name: 'Ben' });
  await other.goto(link);
  await other.getByRole('button', { name: 'Keep it', exact: true }).click();
  await other.getByRole('button', { name: 'Make my reply' }).click();
  await expect(other.getByText('Write a few words first.')).toBeVisible();
  await other.getByLabel(/Reply to Rose/).fill('On my way');
  await other.getByRole('button', { name: 'Make my reply' }).click();
  await other.getByText('Other ways').click();
  await other.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await other.getByRole('button', { name: 'Copy the link' }).click();
  const back = await other.evaluate(() => navigator.clipboard.readText());

  await page.goto(back);
  await page.getByRole('button', { name: 'Keep it', exact: true }).click();
  await expect(page.getByText('On my way')).toBeVisible();
  await page.goto('./#/moments');
  await expect(page.getByText('You’re up to date')).toBeVisible();
  await expect(page.getByText('You shared this with: Family')).toBeVisible();
  await clean(page);
});

test('public voices: one page a day, asked for by hand, after the member is told who', async ({ page }) => {
  const asked: string[] = [];
  await page.route(/public\.api\.bsky\.app/, (route) => {
    asked.push(route.request().url());
    const headers = { 'access-control-allow-origin': '*' };
    if (route.request().url().includes('searchActors')) return route.fulfill({ headers, json: { actors: [{ handle: 'news.example', displayName: 'Town News', verification: { verifiedStatus: 'valid' } }, { handle: 'x.example', displayName: 'Hidden', labels: [{ val: 'porn' }] }] } });
    return route.fulfill({ headers, json: { feed: [{ post: { uri: 'at://x/app/abc', indexedAt: '2026-12-29T08:00:00Z', record: { text: 'The bridge is open again' }, author: {} } }, { post: { uri: 'at://x/app/def', indexedAt: '2026-12-29T09:00:00Z', record: { text: 'Second story' }, author: {} } }] } });
  });
  await firstRun(page);
  await page.goto('./#/moments/follow');
  await page.getByRole('button', { name: 'Yes, I am' }).click();
  await page.getByRole('button', { name: 'Add a voice' }).click();
  await page.getByLabel('Search by name').fill('town');
  await page.getByRole('button', { name: 'Look', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Bluesky');
  expect(asked).toEqual([]);
  await page.getByRole('button', { name: 'Contact them' }).click();
  await expect(page.getByText('Checked by Bluesky')).toBeVisible();
  await expect(page.getByText('Hidden')).toHaveCount(0);
  await page.getByRole('button', { name: 'Follow Town News' }).click();
  await page.getByRole('button', { name: 'Get today’s page' }).click();
  await expect(page.getByText('That is today’s page')).toBeVisible();
  await expect(page.locator('.moment__text')).toHaveText(['Second story', 'The bridge is open again']);
  await expect(page.getByRole('button', { name: 'Get today’s page' })).toHaveCount(0);
  await clean(page);
  const before = asked.length;
  await page.reload();
  await expect(page.getByText('That is today’s page')).toBeVisible();
  expect(asked.length).toBe(before);
});

test('examples are marked, and leave in one step', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/moments');
  await page.getByRole('button', { name: 'See an example' }).click();
  await expect(page.locator('.moment')).toHaveCount(3);
  await expect(page.getByText('Demo', { exact: true })).toHaveCount(3);
  await clean(page);
  await page.getByRole('button', { name: 'Remove the examples' }).click();
  await expect(page.locator('.moment')).toHaveCount(0);
});

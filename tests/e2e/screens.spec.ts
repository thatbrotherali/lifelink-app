/** Every screen at the three review sizes, light and dark: axe, sideways scrolling, large text. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const SIZES = { phone: [360, 740], tablet: [820, 1180], desktop: [1440, 900] } as const;
// Add the paths of new pages here.
const PATHS = ['', 'more', 'messages', 'messages/connect', 'messages/new', 'messages/account', 'messages/recovery', 'learn', 'learn/find', 'learn/find?need=devices', 'learn/item/bc-identifying-and-avoiding-scams', 'learn/mine', 'learn/notes', 'learn/files', 'learn/games', 'learn/games/decision', 'learn/games/memory', 'learn/games/focus', 'learn/games/results', 'learn/course/digital-basics', 'learn/course/digital-basics/passwords/1', 'learn/course/digital-basics/spot-scams/4', 'wellbeing', 'create', 'community', 'safety', 'me', 'me/card', 'me/credits', 'me/settings', 'me/privacy', 'create/music/anthology-1', 'create/music/ease-your-mind/from-adamus', 'create/saved', 'create/read', 'create/watch', 'create/make', 'community/new/event', 'community/new/offer', 'community/new/proposal', 'community/new/poll', 'community/add'];

async function check(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
  await fits(page, where);
}
async function fits(page: Page, where: string) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect.soft(extra, `${where} scrolls sideways`).toBeLessThanOrEqual(0);
}
const open = async (page: Page, path: string) => {
  await page.goto(`./#/${path}`);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
};

for (const [name, [width, height]] of Object.entries(SIZES)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${name} ${colorScheme}`, () => {
      test.use({ viewport: { width, height }, colorScheme, contextOptions: { reducedMotion: 'reduce' } });
      test('all screens', async ({ page }) => {
        test.setTimeout(120_000);
        await page.goto('./');
        await page.getByRole('button', { name: 'Get started' }).waitFor();
        await check(page, 'welcome');
        await page.getByRole('button', { name: 'Get started' }).click();
        await check(page, 'welcome, name');
        await page.getByLabel('Your name').fill('Jo');
        await page.getByRole('button', { name: 'Continue' }).click();
        await page.getByRole('button', { name: 'Skip for now' }).waitFor();
        await check(page, 'welcome, passcode');
        await page.getByRole('button', { name: 'Skip for now' }).click();
        for (const path of PATHS) {
          await open(page, path);
          await check(page, `/${path}`);
        }
      });
    });
  }
}

test('dialogs, with errors shown', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await open(page, 'me/settings');
  await page.getByRole('button', { name: 'Change passcode' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await check(page, 'change passcode');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await check(page, 'delete');
});

for (const [width, height, textSize, dir] of [[360, 740, 200, 'ltr'], [820, 1180, 200, 'ltr'], [1440, 900, 200, 'ltr'], [320, 640, 100, 'ltr'], [360, 740, 100, 'rtl']] as const) {
  test(`fits at ${width}px, text ${textSize}%, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await firstRun(page, { name: 'Wilhelmina Featherstonehaugh-Smythe' });
    await page.evaluate((size) => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: size })), textSize);
    await page.reload();
    for (const path of PATHS) {
      await open(page, path);
      await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
      await fits(page, `/${path}`);
    }
  });
}

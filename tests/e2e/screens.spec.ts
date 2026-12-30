/** Every screen at the three review sizes, light and dark: axe, sideways scrolling, large text. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const SIZES = { phone: [360, 740], tablet: [820, 1180], desktop: [1440, 900] } as const;
// Add the paths of new pages here.
const PATHS = ['', 'find', 'messages', 'messages?example=1', 'messages/example/ben', 'messages/example/garden/call', 'messages/connect', 'messages/new', 'messages/contact/new', 'messages/account', 'messages/recovery', 'learn', 'learn/find', 'learn/find?need=devices', 'learn/item/bc-identifying-and-avoiding-scams', 'learn/mine', 'learn/notes', 'learn/files', 'learn/start', 'learn/start/how', 'learn/games', 'learn/games/decision', 'learn/games/memory', 'learn/games/focus', 'learn/games/results', 'learn/course/digital-basics', 'learn/course/digital-basics/passwords/1', 'learn/course/digital-basics/spot-scams/4', 'wellbeing', 'create', 'create/listen', 'community', 'safety', 'me', 'me/card', 'works', 'works/new', 'works/open', 'works/about', 'works/item/example-garden', 'record', 'record/area/health', 'record/area/work/check', 'record/cv', 'record/cv/add', 'record/stand', 'record/stand/tell', 'record/stand/tell/home', 'record/stand/paper', 'record/due', 'record/due/jobseeker', 'record/due/add', 'record/helper', 'ask', 'ask/connect', 'services', 'services/place', 'services/topic/housing', 'services/topic/safety', 'services/laws', 'services/in/us', 'services/in/au', 'services/in/ke', 'credits', 'credits/shift', 'credits/spend', 'credits/jobs', 'credits/jobs/disability-support-worker', 'credits/town', 'credits/pool', 'credits/cheat', 'credits/papers/T7', 'credits/papers/T9', 'credits/papers/V6', 'skills', 'skills/food', 'skills/first-aid', 'skills/food/test', 'skills/fit', 'credits/papers', 'credits/papers/T3', 'credits/papers/R2', 'credits/papers/L4', 'credits/groups', 'credits/groups/law', 'media', 'media/film', 'media/services', 'media/makers', 'media/saved', 'moments', 'moments/new', 'moments/open', 'moments/lists', 'moments/memories', 'moments/follow', 'credits/open', 'credits/changes', 'credits/papers/L7', 'plan', 'plan/part/credits', 'plan/part/centers', 'plan/part/lifelink', 'plan/progress', 'plan/needed', 'plan/questions', 'plan/read', 'record/due/us-snap', 'services/near', 'market', 'market/credits', 'market/ledger', 'market/join', 'market/rules', 'news', 'news/about', 'news/story/practice', 'me/settings', 'me/privacy', 'create/music/anthology-1', 'create/music/ease-your-mind/from-adamus', 'create/saved', 'create/read', 'create/watch', 'create/watch/sintel', 'create/radio', 'create/make', 'community/new/event', 'community/new/offer', 'community/new/proposal', 'community/new/poll', 'community/add', 'wellbeing/breathing', 'wellbeing/grounding', 'wellbeing/evening', 'wellbeing/health', 'wellbeing/summary', 'wellbeing/about', 'safety/setup', 'safety/practice', 'safety/history', 'safety/about', 'record/area/health/check', 'services/events', 'services/events/home', 'services/events/death', 'services/events/ill', 'services/events/support'];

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
        test.setTimeout(300_000);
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

for (const [colorScheme, textSize] of [['light', 100], ['dark', 200]] as const)
  test(`SOS and Wellbeing in use, ${colorScheme}, text ${textSize}%`, async ({ page, context }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 360, height: 740 });
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 1.23456, longitude: -2.5, accuracy: 18 });
    await firstRun(page, { passcode: PASSCODE });
    const main = page.getByRole('main');
    await open(page, 'safety/setup');
    await main.getByRole('button', { name: 'Save', exact: true }).click();
    await main.getByRole('button', { name: 'Add a person' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await check(page, 'SOS contact, errors');
    await dialog.getByLabel('Name').fill('Ben Adeyemi');
    await dialog.getByLabel('Phone number').fill('+15555550101');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toHaveCount(0);
    await open(page, 'wellbeing');
    await main.getByRole('button', { name: 'Write more about today' }).click();
    await main.getByRole('textbox', { name: 'Sleep, in hours' }).fill('6');
    await main.getByRole('button', { name: 'Day before' }).click();
    await main.getByLabel('Note').fill('I want to die');
    await main.getByText('Show as a table').click();
    await expect(main.getByRole('heading', { name: 'Talk to someone' })).toHaveCount(2);
    await check(page, 'journal in use');
    // Locks the private space, and sets the size of text.
    await page.evaluate((size) => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: size })), textSize);
    await page.reload();
    await check(page, 'journal, locked');
    await open(page, 'safety');
    await check(page, 'SOS, ready');
    await main.getByRole('button', { name: /^Ask for help/ }).click();
    await main.getByLabel('LifeLink passcode', { exact: true }).fill('wrong');
    await page.keyboard.press('Enter');
    await expect(main.getByText(/That passcode is not right/)).toBeVisible();
    await check(page, 'SOS, confirming');
    await main.getByRole('button', { name: 'Go on without confirming' }).click();
    await expect(main.getByRole('link', { name: /^Text Ben Adeyemi Opens/ })).toBeVisible();
    await check(page, 'SOS, alert');
    await open(page, 'wellbeing/breathing');
    await main.getByRole('button', { name: 'Start' }).click();
    await check(page, 'breathing');
  });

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

for (const colorScheme of ['light', 'dark'] as const) for (const textSize of [100, 200])
  test(`Home as big buttons, ${colorScheme}, text ${textSize}%`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await firstRun(page);
    await page.evaluate((size) => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: size, home: 'simple' })), textSize);
    await page.reload();
    await expect(page.getByRole('link', { name: /^Call or message/ })).toBeVisible();
    await check(page, 'simple Home');
  });

/** What stands on "Ask or find" while typing and after asking, and a list with a passcode being set. */
for (const [colorScheme, width, textSize] of [['light', 360, 100], ['dark', 320, 200], ['dark', 1440, 100]] as const)
  test(`asking and life events in use, ${colorScheme}, ${width}px, text ${textSize}%`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 740 });
    await firstRun(page);
    await page.evaluate((size) => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: size })), textSize);
    await page.reload();
    const main = page.getByRole('main');
    await open(page, 'find');
    await page.getByRole('searchbox').fill('my husband hits me');
    await expect(main.getByText('If this is an emergency, call now')).toBeVisible();
    await check(page, 'find, typing');
    await page.keyboard.press('Enter');
    await expect(main.getByText('These fit best:')).toBeVisible();
    await page.getByRole('searchbox').fill('zorbleflap wuggles');
    await page.keyboard.press('Enter');
    await expect(main.getByText('This is what LifeLink has:')).toBeVisible();
    await check(page, 'find, answered');
    await open(page, 'services/events/work');
    await main.getByRole('checkbox').first().check();
    await main.getByRole('button', { name: 'Keep this list' }).click();
    await check(page, 'event, keeping');
  });

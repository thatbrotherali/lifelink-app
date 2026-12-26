/** Create & enjoy and Community with things in them: axe, sideways scrolling and, if asked, pictures. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { honestBook } from '../fixtures/books';
import { makeZip } from '../fixtures/zip';
import { expect, firstRun, PASSCODE, test } from './helpers';

const SHOTS = process.env.LIFELINK_SHOTS;
const SIZES = { phone: [360, 740], tablet: [820, 1180], desktop: [1440, 900] } as const;
const heading = (page: Page) => page.getByRole('main').getByRole('heading', { level: 1 });
const main = (page: Page) => page.getByRole('main');

for (const [name, [width, height]] of Object.entries(SIZES)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${name} ${colorScheme}`, () => {
      test.use({ viewport: { width, height }, colorScheme, contextOptions: { reducedMotion: 'reduce' } });
      test('pages with something on them', async ({ page }) => {
        test.setTimeout(150_000);
        const look = async (what: string) => {
          await heading(page).waitFor();
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), what).toEqual([]);
          expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${what} scrolls sideways`).toBeLessThanOrEqual(0);
          if (SHOTS) await page.screenshot({ path: `${SHOTS}/${what}-${name}-${colorScheme}.png` });
        };
        const go = async (path: string, what?: string) => {
          await page.goto(`./#/${path}`);
          await heading(page).waitFor();
          if (what) await look(what);
        };
        await firstRun(page, { passcode: PASSCODE });
        await go('create', 'create');
        await go('create/music/anthology-1/breathe', 'track');
        await page.getByRole('button', { name: /^Save for offline/ }).click();
        await main(page).getByText('Saved on this device').waitFor();
        await page.getByRole('button', { name: 'Play', exact: true }).click();
        await main(page).getByRole('button', { name: 'Pause' }).waitFor();
        await page.getByRole('slider', { name: 'Place in the track' }).fill('3');
        await main(page).getByRole('button', { name: 'Pause' }).click();
        await look('player');
        await go('create/music/anthology-1', 'album');
        await go('create/saved', 'saved');
        await go('create/read');
        await main(page).locator('input[type=file]').setInputFiles({ name: 'garden.epub', mimeType: 'application/epub+zip', buffer: Buffer.from(makeZip(honestBook)) });
        await page.getByRole('link', { name: 'Start reading' }).waitFor();
        await look('book');
        await go('create/read', 'read');
        await go('create/watch', 'watch');
        await go('create/make');
        await page.getByRole('button', { name: 'Draw' }).click();
        const box = (await page.getByRole('img', { name: /^Drawing paper/ }).boundingBox())!;
        await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6);
        await page.mouse.down();
        for (let i = 0; i <= 20; i++) await page.mouse.move(box.x + box.width * (0.2 + i * 0.03), box.y + box.height * (0.6 - Math.sin(i / 3) * 0.2));
        await page.mouse.up();
        await main(page).getByText('Saved on this device').waitFor();
        await look('draw');
        await go('create/make');
        await page.getByRole('button', { name: 'Write' }).click();
        await page.getByLabel('Your text').fill('The first line of a letter.');
        await main(page).getByText('Saved on this device').waitFor();
        await look('write');
        await go('create/make', 'make');
        await page.getByRole('button', { name: 'Record', exact: true }).click();
        await look('record');

        await go('community', 'community-empty');
        await page.getByRole('button', { name: 'Show examples' }).click();
        await main(page).getByText('These are examples').waitFor();
        await look('community');
        await page.getByRole('link', { name: /^A shared tool library/ }).click();
        await page.getByText('Less waste').waitFor();
        await look('proposal');
        await go('community/new/event', 'event-form');
        await page.getByLabel('Title').fill('Choir practice');
        await page.getByLabel('Starts').fill('2028-03-04T18:30');
        await page.getByLabel('Place').fill('Church hall');
        await page.getByRole('button', { name: 'Save' }).click();
        await page.getByRole('button', { name: 'Save calendar file' }).waitFor();
        await look('event');
        await go('community/new/poll');
        await page.getByLabel('Question').fill('Tea or coffee?');
        await page.getByLabel(/^Answers to choose from/).fill('Tea\nCoffee\nNeither, thank you');
        await page.getByRole('button', { name: 'Save' }).click();
        await page.getByRole('link', { name: 'Ask people in this room' }).click();
        for (const choice of ['Tea', 'Coffee', 'Tea']) {
          await page.getByRole('button', { name: 'I am ready to answer' }).click();
          await page.getByLabel(choice, { exact: true }).check();
          if (choice === 'Coffee') await look('room');
          await page.getByRole('button', { name: 'Save my answer' }).click();
          await page.getByRole('heading', { name: /^Thank you/ }).waitFor();
        }
        await page.getByRole('link', { name: 'End and show the count' }).click();
        await page.getByText('3 answers so far').waitFor();
        await look('poll');
        await go('community/add');
        await page.getByLabel('Or paste a code').fill('lifelink:contact?x');
        await page.getByRole('button', { name: 'Open the code' }).click();
        await page.getByText('This is a LifeLink card.').waitFor();
        await look('add');
      });
    });
  }
}

test('the small player with very large text', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await firstRun(page);
  await page.evaluate(() => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: 200 })));
  await page.reload();
  await page.goto('./#/create/music/anthology-1');
  await page.getByRole('button', { name: 'Play Party at My Father\'s House' }).click();
  await page.goto('./#/learn');
  const dock = page.locator('.create-dock');
  await expect(dock).toBeVisible();
  expect(await dock.evaluate((e) => [...e.querySelectorAll('a, button')].every((x) => { const a = x.getBoundingClientRect(), b = e.getBoundingClientRect(); return a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.right <= b.right + 1; }))).toBe(true);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/dock-large-text.png` });
});

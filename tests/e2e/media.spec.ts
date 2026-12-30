import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { firstRun } from './helpers';

/** Half a minute of silence. */
function silence(seconds: number): Buffer {
  const rate = 8000;
  const b = Buffer.alloc(44 + rate * seconds, 128);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + rate * seconds, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write('data', 36);
  b.writeUInt32LE(rate * seconds, 40);
  return b;
}

const clean = async (page: Page) => expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
async function libraries(page: Page): Promise<string[]> {
  const asked: string[] = [];
  await page.context().route(/^https:\/\//, (route) => {
    const url = new URL(route.request().url());
    asked.push(url.href);
    const headers = { 'access-control-allow-origin': '*' };
    if (url.pathname.endsWith('advancedsearch.php')) {
      const film = url.search.includes('feature_films');
      return route.fulfill({ headers, json: { response: { docs: film ? [{ identifier: 'girl', title: 'His Girl Friday', creator: 'Howard Hawks', year: 1940, licenseurl: 'http://creativecommons.org/licenses/publicdomain/' }] : [{ identifier: 'pride', title: 'Pride and Prejudice', creator: 'Jane Austen' }] } } });
    }
    if (url.pathname.startsWith('/metadata/')) return route.fulfill({ headers, json: { metadata: { identifier: 'pride', title: 'Pride and Prejudice', creator: 'Jane Austen', description: '<p>About manners.</p>' }, files: [1, 2].map((n) => ({ name: `c${n}_64kb.mp3`, format: '64Kbps MP3', title: `Chapter ${n}`, length: '10:00' })) } });
    if (url.pathname.endsWith('.mp3')) return route.fulfill({ headers, contentType: 'audio/wav', body: silence(30) });
    if (url.host === 'itunes.apple.com') return route.fulfill({ status: 503, headers, body: '' });
    return route.fulfill({ headers, json: {} });
  });
  return asked;
}

test('one search asks every library, after the member said yes, and one that fails does not stop the others', async ({ page }) => {
  const asked = await libraries(page);
  await firstRun(page);
  await page.getByRole('navigation').getByRole('link', { name: 'Enjoy' }).click();
  await page.getByLabel('What would you like?').fill('pride');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('heading', { name: 'Open the libraries' })).toBeVisible();
  expect(asked).toEqual([]);
  await page.getByRole('button', { name: 'Open the libraries' }).click();
  await expect(page.getByRole('link', { name: /His Girl Friday/ })).toBeVisible();
  await expect(page.getByText('This library did not answer')).toBeVisible();
  await clean(page);
});

test('an ABC station says why it opens in ABC listen, and asks the ABC for nothing', async ({ page }) => {
  const asked = await libraries(page);
  await page.context().route(/radio-browser\.info/, (route) => route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: [{ stationuuid: 'jazz', name: 'ABC Jazz', country: 'Australia', countrycode: 'AU', homepage: 'https://www.abc.net.au/listen/live/jazz', url_resolved: 'https://streaming.abc-cdn.net.au/jazz.m3u8', hls: 1 }] }));
  await firstRun(page);
  await page.goto('./#/media/radio');
  await page.getByRole('button', { name: 'Open the libraries' }).click();
  await page.getByRole('link', { name: /ABC Jazz.*Opens in ABC listen/ }).first().click();
  await expect(page.getByText('We have asked the ABC')).toBeVisible();
  await expect(page.getByText('By Australia')).toHaveCount(0);
  await clean(page);
  await page.getByRole('button', { name: 'Listen in ABC listen' }).click();
  await expect(page.getByRole('dialog')).toContainText('ABC listen');
  expect(asked.filter((a) => a.includes('abc'))).toEqual([]);
});

test('a book read aloud plays on while the member moves, and is there to carry on with', async ({ page }) => {
  await libraries(page);
  await firstRun(page);
  await page.goto('./#/media/audiobook/archive/pride');
  await page.getByRole('button', { name: 'Open the libraries' }).click();
  await page.getByRole('button', { name: /Chapter 2/ }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.getByRole('button', { name: 'Forward 30 seconds' }).focus();
  await page.waitForTimeout(6500);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await clean(page);
  await page.goto('./#/learn');
  await expect(page.getByRole('region', { name: 'Player' })).toContainText('Chapter 2');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.goto('./#/media');
  await expect(page.getByRole('heading', { name: 'Carry on' })).toBeVisible();
  await page.goto('./#/media/makers');
  await expect(page.getByText('Jane Austen')).toBeVisible();
  await expect(page.getByText('3.75 credits', { exact: true })).toBeVisible();
  await clean(page);
  await page.goto('./#/media/saved');
  await expect(page.getByRole('link', { name: /Pride and Prejudice/ })).toBeVisible();
});

test('something found can be passed on', async ({ page }) => {
  await libraries(page);
  await firstRun(page);
  await page.goto('./#/media/audiobook/archive/pride');
  await page.getByRole('button', { name: 'Open the libraries' }).click();
  await page.getByRole('link', { name: 'Share with your people' }).click();
  await expect(page.locator('.moment__found')).toContainText('Pride and Prejudice');
});

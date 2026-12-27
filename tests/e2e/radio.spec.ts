import { expect, test, type Page } from '@playwright/test';
import { firstRun } from './helpers';

/** Stands in for the stations and the film host: the tests never reach the real ones. */
async function outside(page: Page, asked: string[]) {
  await page.route(/srg-ssr\.ch|radionz\.co\.nz|streamguys1\.com|archive\.org/, async (route) => {
    asked.push(new URL(route.request().url()).host);
    if (route.request().url().includes('archive.org')) return route.abort();
    // Four minutes of silence, as a station would send it.
    const rate = 8000, n = rate * 240, wav = Buffer.alloc(44 + n, 128);
    wav.write('RIFF', 0); wav.writeUInt32LE(36 + n, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate, 28);
    wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(n, 40);
    return route.fulfill({ body: wav, contentType: 'audio/wav' });
  });
}
const main = (page: Page) => page.getByRole('main');

test('radio asks once, plays on through the app, gives way to music, and stops for SOS', async ({ page }) => {
  const asked: string[] = [];
  await outside(page, asked);
  await firstRun(page);
  await page.goto('./#/create');
  await main(page).getByRole('link', { name: /^Listen/ }).click();
  await main(page).getByRole('link', { name: /^Radio/ }).click();
  await expect(main(page).getByText('An hour of radio')).toBeVisible();
  await main(page).getByRole('button', { name: 'Play Radio Swiss Jazz' }).click();
  await expect(page.getByRole('dialog')).toContainText('They will see your internet address');
  expect(asked).toEqual([]);
  await page.getByRole('button', { name: 'Not now' }).click();
  expect(asked).toEqual([]);
  await main(page).getByRole('button', { name: 'Play Radio Swiss Jazz' }).click();
  await page.getByLabel('Do not ask me again for SRG SSR').check();
  await page.getByRole('dialog').getByRole('button', { name: 'Play' }).click();
  await expect(main(page).getByText('Playing live')).toBeVisible();
  // The same broadcaster is not asked about twice; another one is.
  await main(page).getByRole('button', { name: 'Play Radio Swiss Classic' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(main(page).getByRole('button', { name: 'Stop Radio Swiss Classic' })).toBeVisible();
  await expect(main(page).getByText('Playing live')).toHaveCount(1);
  await main(page).getByRole('button', { name: 'Play KEXP' }).click();
  await expect(page.getByRole('dialog')).toContainText('KEXP Seattle');
  await page.getByRole('button', { name: 'Not now' }).click();

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn' }).click();
  const dock = page.locator('.shell__dock').getByRole('region', { name: 'Radio' });
  await expect(dock.getByText('Playing live')).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'SOS' }).click();
  await expect(dock).toHaveCount(0);
  await page.goBack();
  await expect(dock.getByText('Stopped')).toBeVisible();
  await dock.getByRole('button', { name: 'Play Radio Swiss Classic' }).click();
  await expect(dock.getByText('Playing live')).toBeVisible();

  await page.goto('./#/create/music/anthology-1');
  await page.getByRole('button', { name: 'Play album' }).click();
  await expect(page.locator('.shell__dock').getByRole('region', { name: 'Music player' })).toBeVisible();
  await expect(dock).toHaveCount(0);
});

test('a film contacts its host only after a yes, and says when it cannot be played', async ({ page }) => {
  const asked: string[] = [];
  await outside(page, asked);
  await firstRun(page);
  await page.goto('./#/create/watch');
  await main(page).getByRole('link', { name: /^Sintel/ }).click();
  await expect(main(page).getByText('© Blender Foundation')).toBeVisible();
  await expect(main(page).getByText('Creative Commons Attribution 3.0')).toBeVisible();
  await main(page).getByRole('button', { name: 'Play Sintel' }).click();
  await expect(page.getByRole('dialog', { name: 'Play from Internet Archive?' })).toBeVisible();
  expect(asked).toEqual([]);
  await page.getByRole('dialog').getByRole('button', { name: 'Play' }).click();
  await expect.poll(() => asked).toContain('archive.org');
  await expect(main(page).getByText('The film could not be played.')).toBeVisible();
});

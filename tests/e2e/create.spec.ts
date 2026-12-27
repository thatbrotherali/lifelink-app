import { test as plain, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { honestBook } from '../fixtures/books';
import { TONE_SECONDS } from '../fixtures/tones';
import { makeZip } from '../fixtures/zip';
import { expect, firstRun, PASSCODE, test } from './helpers';
import { plays, sound, watchAudio } from './sound';

const main = (page: Page) => page.getByRole('main');
const h1 = (page: Page, name: string | RegExp) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const dock = (page: Page) => page.locator('.shell__dock').getByRole('region', { name: 'Music player' });
const full = (page: Page) => main(page).getByRole('region', { name: 'Music player' });
const controlled = async (page: Page) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) location.reload();
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
};

test('music plays on through the app, and stops for SOS without starting again', async ({ page }) => {
  await watchAudio(page);
  await page.setViewportSize({ width: 360, height: 740 });
  await firstRun(page);
  await page.goto('./#/create');
  await main(page).getByRole('link', { name: /^Listen/ }).click();
  await expect(main(page).getByText('Music by Shareef Ali Rashada')).toBeVisible();
  expect(await sound(page)).toBeUndefined();
  await page.getByRole('link', { name: 'Music to Ease Your Mind 2013, 9 tracks' }).click();
  await h1(page, 'Music to Ease Your Mind');
  await expect(main(page).locator('.create-tracks li')).toHaveCount(9);
  await page.getByRole('button', { name: 'Play album' }).click();
  await plays(page, 'from-adamus.mp3');
  await expect(dock(page).getByText('From Adamus')).toBeVisible();

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn' }).click();
  await h1(page, 'Learn');
  await plays(page, 'from-adamus.mp3');
  // The small player covers neither the bar nor the end of the page.
  const box = (await dock(page).boundingBox())!;
  const bar = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(bar.y + 0.5);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const end = await main(page).locator('.ll-page').evaluate((e) => e.getBoundingClientRect().bottom);
  expect(end).toBeLessThanOrEqual(box.y);

  await page.getByRole('banner').getByRole('link', { name: 'SOS' }).click();
  await expect.poll(async () => (await sound(page))!.playing).toBe(false);
  await expect(dock(page)).toHaveCount(0);
  await page.goBack();
  await expect(dock(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  expect((await sound(page))!.playing).toBe(false);
  await dock(page).getByRole('button', { name: 'Play', exact: true }).click();
  await plays(page, 'from-adamus.mp3');
  await dock(page).getByRole('button', { name: 'Stop and close the player' }).click();
  await expect(dock(page)).toHaveCount(0);

  // The front page offers what was on last, and starts nothing by itself.
  await page.goto('./#/create');
  await expect(main(page).getByRole('link', { name: /^Carry on listening\s*From Adamus/ })).toBeVisible();
  await expect(dock(page)).toHaveCount(0);
  await main(page).getByRole('button', { name: 'Play From Adamus' }).click();
  await plays(page, 'from-adamus.mp3');
});

test('the full player: seek by keyboard, next, volume, lock screen, timer, and the end of the album', async ({ page }) => {
  await watchAudio(page);
  await firstRun(page);
  await page.goto('./#/create/music/ease-your-mind/party-at-my-fathers-house');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await plays(page, 'party-at-my-fathers-house.mp3');
  await expect(dock(page)).toHaveCount(0);
  const place = full(page).getByRole('slider', { name: 'Place in the track' });
  await expect(place).toHaveAttribute('max', String(TONE_SECONDS));
  await place.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect((await sound(page))!.at).toBeGreaterThanOrEqual(2);
  await expect(place).toHaveAttribute('aria-valuetext', /^0 min \d s of 0 min 6 s$/);
  await full(page).getByLabel('Volume').fill('40');
  expect(await page.evaluate(() => (window as unknown as { sounds: HTMLAudioElement[] }).sounds.find((x) => x.currentSrc)!.volume)).toBe(0.4);
  expect(await page.evaluate(() => [navigator.mediaSession.metadata?.title, navigator.mediaSession.metadata?.artist, navigator.mediaSession.playbackState])).toEqual(['Party at My Father\'s House', 'That Brother Ali', 'playing']);

  // The last track follows by itself, the page goes along, and then it is over.
  await h1(page, 'Softly, Softly');
  await plays(page, 'softly-softly.mp3');
  await expect(full(page).getByRole('button', { name: 'Next track' })).toBeDisabled();
  await expect(full(page).getByText('The album has finished.')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(700);
  expect((await sound(page))!.playing).toBe(false);

  await full(page).getByRole('button', { name: 'Play', exact: true }).click();
  await h1(page, 'From Adamus');
  await full(page).getByLabel('Stop the music').selectOption('After this track');
  await expect.poll(async () => (await sound(page))!.playing, { timeout: 15_000 }).toBe(false);
  await h1(page, 'It\'s a New Year, It\'s Time to Get Down');
  await expect(full(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('saved tracks play and seek without a connection, and can be removed', async ({ page, context }) => {
  await watchAudio(page);
  await firstRun(page);
  await controlled(page);
  await page.goto('./#/create/music/anthology-1/breathe');
  await page.getByRole('button', { name: /^Save for offline/ }).click();
  await expect(main(page).getByText('Saved on this device')).toBeVisible();
  const kept = await page.evaluate(async () => Promise.all((await caches.keys()).map(async (name) => [name, (await (await caches.open(name)).keys()).filter((r) => r.url.endsWith('.mp3')).length])));
  expect(kept.filter(([, n]) => n)).toEqual([['lifelink-music', 1]]);

  await context.setOffline(true);
  await page.reload();
  await expect(main(page).getByText('You are offline. Tracks you saved still play.')).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await plays(page, 'breathe.mp3');
  await full(page).getByRole('slider', { name: 'Place in the track' }).fill('4');
  await expect.poll(async () => (await sound(page))!.at).toBeGreaterThanOrEqual(4);
  const piece = await page.evaluate(async () => {
    const r = await fetch('media/music/breathe.mp3', { headers: { Range: 'bytes=0-3' } });
    return [r.status, r.headers.get('content-range'), await r.text()];
  });
  expect(piece).toEqual([206, `bytes 0-3/${44 + TONE_SECONDS * 16_000}`, 'RIFF']);

  await page.goto('./#/create/music/anthology-1');
  await expect(page.getByRole('button', { name: 'Play Rejoice!' })).toBeDisabled();
  await expect(page.getByText('1 of 23 tracks saved on this device')).toBeVisible();
  await context.setOffline(false);
  await page.goto('./#/create/saved');
  await expect(main(page).getByText('0.1 MB').first()).toBeVisible();
  await page.getByRole('button', { name: 'Remove Breathe' }).click();
  await expect(main(page).getByText('No music is saved')).toBeVisible();
  expect(await page.evaluate(() => caches.has('lifelink-music'))).toBe(false);
});

test('listening keeps nothing, and deleting everything removes saved music', async ({ page }) => {
  await watchAudio(page);
  await firstRun(page);
  await controlled(page);
  await page.goto('./#/create/music/anthology-1');
  await page.getByRole('button', { name: 'Play UCMF' }).click();
  await plays(page, 'ucmf.mp3');
  expect(await page.evaluate(() => caches.has('lifelink-music'))).toBe(false);
  await page.getByRole('button', { name: /^Save album for offline \(5\d\.\d MB\)/ }).click();
  await expect(page.getByText('23 of 23 tracks saved on this device')).toBeVisible();
  await page.goto('./#/me/settings');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything now' }).click();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
  expect(await page.evaluate(() => caches.has('lifelink-music'))).toBe(false);
});

// Not the shared `test`: the browser itself reports missing files, and one outside page is opened on purpose.
plain('says plainly when a site has no recordings', async ({ page }) => {
  await page.route('**/media/music/**', (route) => route.fulfill({ status: 404 }));
  await firstRun(page);
  await page.goto('./#/create/music/anthology-1');
  await expect(page.getByText('Music is not available here')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play album' })).toBeDisabled();
  await expect(page.getByRole('button', { name: /^Save album/ })).toBeDisabled();
});
plain('outside links ask first and name the website', async ({ page, context }) => {
  const seen: string[] = [];
  await context.route(/^https:\/\//, async (route) => {
    seen.push(route.request().url());
    await route.fulfill({ contentType: 'text/html', body: '<title>x</title>' });
  });
  await firstRun(page);
  await page.goto('./#/create/music/anthology-1');
  await page.getByRole('button', { name: 'Apple Music' }).click();
  await expect(page.getByRole('dialog').getByText('music.apple.com')).toBeVisible();
  expect(seen).toEqual([]);
  const popup = context.waitForEvent('page');
  await page.getByRole('dialog').getByRole('link', { name: 'Open in a new tab' }).click();
  await (await popup).waitForLoadState();
  expect(seen[0]).toBe('https://music.apple.com/album/1093656214');
  await page.goto('./#/create/read');
  await page.getByRole('button', { name: 'Project Gutenberg' }).click();
  await expect(page.getByRole('dialog').getByText('www.gutenberg.org')).toBeVisible();
});

test('a book opens, remembers the place offline, and can be removed', async ({ page, context }) => {
  await firstRun(page);
  await controlled(page);
  await page.goto('./#/create/read');
  const input = main(page).locator('input[type=file]');
  await input.setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') });
  await expect(page.getByText('This is a PDF.')).toBeVisible();
  await context.setOffline(true);
  await input.setInputFiles({ name: 'garden.epub', mimeType: 'application/epub+zip', buffer: Buffer.from(makeZip(honestBook)) });
  await h1(page, 'Growing vegetables at home');
  await page.getByRole('link', { name: 'Start reading' }).click();
  await page.getByRole('link', { name: 'Next page' }).click();
  await h1(page, 'Watering');
  await expect.poll(async () => page.evaluate(() => document.querySelector('.ll-doc')?.textContent?.length)).toBeGreaterThan(10);
  await page.goto('./#/create/read');
  await page.getByRole('link', { name: /Growing vegetables.*page 2 of 2/ }).click();
  await page.getByRole('link', { name: 'Carry on at page 2' }).click();
  await h1(page, 'Watering');
  await page.goBack();
  await page.getByRole('button', { name: 'Remove from this device' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove from this device' }).click();
  await expect(page.getByText('No books yet.')).toBeVisible();
  // The two shelves are separate.
  await page.goto('./#/learn/files');
  await expect(page.getByText('No files yet.')).toBeVisible();
});

test('writing and drawing are saved in private, and leave only as files', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/create/make');
  await expect(page.getByText('Publishing it to other members is not built.')).toBeVisible();
  await page.getByRole('button', { name: 'Write' }).click();
  await page.getByLabel('Title').fill('Spring / 2027');
  await page.getByLabel('Your text').fill('First line\nSecond line');
  await expect(page.getByText('Saved on this device')).toBeVisible();
  const text = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save as a file' }).click();
  expect((await text).suggestedFilename()).toBe('Spring 2027.txt');
  expect(await readFile(await (await text).path(), 'utf8')).toBe('Spring / 2027\n\nFirst line\nSecond line');
  // Leaving at once must not lose the last words.
  await page.getByLabel('Your text').fill('Changed just before leaving');
  await page.getByRole('link', { name: 'Make', exact: true }).click();
  await page.getByRole('link', { name: /^Spring/ }).click();
  await expect(page.getByLabel('Your text')).toHaveValue('Changed just before leaving');
  await page.getByRole('link', { name: 'Make', exact: true }).click();

  await page.getByRole('button', { name: 'Draw' }).click();
  await page.getByRole('radio', { name: 'Red' }).check({ force: true });
  const paper = page.getByRole('img', { name: /^Drawing paper/ });
  const box = (await paper.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, box.y + 120, { steps: 8 });
  await page.mouse.up();
  await page.mouse.click(box.x + 250, box.y + 60);
  await expect(page.getByRole('img', { name: /2 strokes/ })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('img', { name: /1 strokes/ })).toBeVisible();
  await expect(page.getByText('Saved on this device')).toBeVisible();
  const picture = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save as a file' }).click();
  expect((await picture).suggestedFilename()).toBe('Untitled drawing.png');
  expect((await readFile(await (await picture).path())).subarray(1, 4).toString()).toBe('PNG');
  await page.reload();
  await main(page).getByRole('button', { name: 'Unlock' }).waitFor();
  await page.getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByRole('button', { name: 'Unlock' }).click();
  await expect(page.getByRole('img', { name: /1 strokes/ })).toBeVisible();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await h1(page, 'Make');
  await expect(main(page).getByRole('link', { name: /Drawing/ })).toHaveCount(0);
});

test('the member’s own video plays from the device and stops the music', async ({ page }) => {
  await watchAudio(page);
  await firstRun(page);
  await page.goto('./#/create/music/anthology-1');
  await page.getByRole('button', { name: 'Play album' }).click();
  await plays(page, 'rejoice.mp3');
  await page.goto('./#/create/watch');
  // A short film made by the browser itself.
  const film = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const r = new MediaRecorder(c.captureStream(20), { mimeType: 'video/webm' });
    const parts: Blob[] = [];
    r.ondataavailable = (e) => parts.push(e.data);
    r.start();
    for (let i = 0; i < 20; i++) {
      g.fillStyle = `hsl(${i * 18} 50% 50%)`;
      g.fillRect(0, 0, 64, 64);
      await new Promise((d) => setTimeout(d, 50));
    }
    await new Promise((d) => { r.onstop = d; r.stop(); });
    return [...new Uint8Array(await new Blob(parts).arrayBuffer())];
  });
  await main(page).locator('input[type=file]').setInputFiles({ name: 'garden.webm', mimeType: 'video/webm', buffer: Buffer.from(film) });
  const video = main(page).locator('video');
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await video.evaluate((v: HTMLVideoElement) => v.play());
  await expect.poll(async () => (await sound(page))!.playing).toBe(false);
  await main(page).locator('input[type=file]').setInputFiles({ name: 'x.mov', mimeType: 'video/quicktime', buffer: Buffer.from('no video') });
  await expect(page.getByText('This browser cannot play this kind of video.')).toBeVisible();
});

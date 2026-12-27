import AxeBuilder from '@axe-core/playwright';
import { test as plain, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { cartridge, honestBook, hostileBook } from '../fixtures/books';
import { makeZip, type ZipInput } from '../fixtures/zip';
import { expect, firstRun, PASSCODE, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
const h1 = (page: Page, name: string | RegExp) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const choose = async (page: Page, files: ZipInput[], name: string) => {
  await page.goto('./#/learn/files');
  await main(page).locator('input[type=file]').setInputFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(makeZip(files)) });
};
const goOffline = async (page: Page) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) location.reload();
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.context().setOffline(true);
};
const noSeriousProblems = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
};

test('finds lessons by need, by words and by filter, and Back keeps the list', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/learn');
  await expect(page.getByText('None of these organisations has endorsed LifeLink')).toBeVisible();
  await page.getByRole('link', { name: /^Money/ }).click();
  await h1(page, 'Money');
  await expect(main(page).getByRole('status')).toHaveText('5 results');
  await page.getByLabel('What do you want to learn?').fill('bank');
  await expect(main(page).getByRole('status')).toHaveText('3 results');
  await page.getByRole('link', { name: /^Banking online/ }).click();
  await h1(page, 'Banking online');
  await page.goBack();
  await expect(page.getByLabel('What do you want to learn?')).toHaveValue('bank');
  await expect(main(page).getByRole('status')).toHaveText('3 results');
  await page.getByLabel('What do you want to learn?').fill('qqqq');
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await page.getByLabel('Works offline in LifeLink').check();
  await expect(main(page).getByRole('status')).toHaveText('1 result');
  await page.goto('./#/learn');
  await page.getByLabel('What do you want to learn?').fill('scam');
  await page.keyboard.press('Enter');
  await h1(page, 'Find lessons');
  await expect(page.getByRole('link', { name: /^Online scams/ })).toBeVisible();
});

test('the closure notice disappears by itself', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-03T22:58:30Z') });
  await firstRun(page);
  await page.goto('./#/learn/item/bc-wi-fi-and-mobile-networks');
  const notice = page.getByText('Be Connected says its lessons are unavailable until 9am on 4 January 2027');
  await expect(notice).toBeVisible();
  await page.clock.runFor(3 * 60_000);
  await expect(notice).toHaveCount(0);
});

// Not the shared `test`: following the link on purpose contacts another host, which is answered here.
plain('leaving LifeLink says where to, opens a new tab without a trace, and is marked by hand', async ({ page, context }) => {
  const seen: { url: string; referer?: string }[] = [];
  await context.route(/^https:\/\//, async (route) => {
    seen.push({ url: route.request().url(), referer: (await route.request().allHeaders()).referer });
    await route.fulfill({ contentType: 'text/html', body: '<title>Provider</title>' });
  });
  await firstRun(page);
  await page.goto('./#/learn/item/ol-everyday-maths-1');
  await page.getByRole('button', { name: 'Save for later' }).click();
  await expect(main(page).getByText(/^Saved /)).toBeVisible();
  await page.getByRole('button', { name: 'Go to the website' }).click();
  const dialog = page.getByRole('dialog', { name: 'You are leaving LifeLink' });
  await expect(dialog.getByText('You are going to OpenLearn (The Open University)')).toBeVisible();
  await expect(dialog.getByText('www.open.edu')).toBeVisible();
  await noSeriousProblems(page);
  await dialog.getByRole('button', { name: 'Stay here' }).click();
  expect(seen).toEqual([]);
  await page.getByRole('button', { name: 'Go to the website' }).click();
  const link = dialog.getByRole('link', { name: 'Open in a new tab' });
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  const popup = context.waitForEvent('page');
  await link.click();
  const tab = await popup;
  await tab.waitForLoadState();
  expect(await tab.evaluate(() => [window.opener, document.referrer])).toEqual([null, '']);
  expect(seen[0]).toEqual({ url: 'https://www.open.edu/openlearn/science-maths-technology/everyday-maths-1/content-section-overview', referer: undefined });
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByText(/^You opened this on/)).toBeVisible();
  await page.getByRole('button', { name: 'Mark as finished' }).click();
  await expect(page.getByText(/LifeLink cannot check outside courses/)).toBeVisible();
  await page.goto('./#/learn/mine');
  await expect(main(page).getByText('Marked by you')).toBeVisible();
});

test('a lesson works offline from the first visit, with the keyboard, and resumes', async ({ page }) => {
  await firstRun(page);
  await expect(page.getByText('0 of 5 lessons finished')).toBeHidden();
  await goOffline(page);
  await page.goto('./#/learn/course/digital-basics');
  await page.reload();
  await page.getByRole('link', { name: 'Start the first lesson' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Four ways to touch the screen' })).toBeFocused();
  await page.getByRole('link', { name: 'Next' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Home, apps and going back' })).toBeFocused();

  // Leave and come back.
  await page.goto('./#/');
  await page.reload();
  await expect(page.getByText('0 of 5 lessons finished')).toBeVisible();
  await main(page).getByRole('link', { name: /0 of 5 lessons finished/ }).click();
  await page.getByRole('link', { name: /^Continue: Find your way/ }).click();
  await h1(page, 'Home, apps and going back');
  await page.getByRole('link', { name: 'Next' }).click();
  await page.getByRole('link', { name: 'Next' }).click();
  await h1(page, 'Check what you know');

  // Answer by keyboard: nothing chosen, wrong, right.
  const check = page.locator('form').first();
  await check.getByRole('button', { name: 'Check my answer' }).focus();
  await page.keyboard.press('Enter');
  await expect(check.getByText('Choose an answer first.')).toBeVisible();
  await check.getByRole('radio', { name: 'Delete the app' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(check.getByRole('status')).toContainText('Not quite. There is no need.');
  await check.getByRole('radio', { name: /^Go to the Home screen/ }).check();
  await check.getByRole('button', { name: 'Check my answer' }).click();
  await expect(check.getByRole('status')).toContainText('That is right.');
  await noSeriousProblems(page);
  await page.getByRole('button', { name: 'Finish the lesson' }).click();
  await h1(page, 'Lesson finished');
  await expect(page.getByText('What it covered: Touch, apps, going back, and making things easier to see.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Added to My record' })).toHaveAttribute('href', '#/record/area/learning');
  await expect(page.getByText('1 of 5 lessons finished')).toBeVisible();
  await page.getByRole('link', { name: /^Next lesson: Wi-Fi/ }).click();
  await h1(page, 'Two ways to get online');
});

test('finishing every lesson offers other providers', async ({ page }) => {
  await firstRun(page);
  for (const lesson of ['your-phone', 'wifi-and-data', 'passwords', 'spot-scams', 'after-a-scam']) {
    const last = { 'your-phone': 4, 'wifi-and-data': 4, passwords: 5, 'spot-scams': 4, 'after-a-scam': 5 }[lesson];
    await page.goto(`./#/learn/course/digital-basics/${lesson}/${last}`);
    await page.getByRole('button', { name: 'Finish the lesson' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /finished/ })).toBeVisible();
  }
  await h1(page, 'You finished this course');
  await expect(page.getByRole('heading', { name: 'Go further with other providers' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Identifying and avoiding scams/ })).toBeVisible();
  await page.goto('./#/');
  await expect(page.getByRole('heading', { name: 'Continue learning' })).toHaveCount(0);
});

test('opens an EPUB offline, keeps the place, and removes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await firstRun(page);
  await goOffline(page);
  await choose(page, honestBook, 'garden.epub');
  await h1(page, 'Growing vegetables at home');
  await expect(page.getByText('Made for testing. CC BY 4.0, https://creativecommons.org/licenses/by/4.0/')).toBeVisible();
  await noSeriousProblems(page);
  await page.getByRole('link', { name: 'Start reading' }).click();
  await h1(page, 'Choosing a place');
  const picture = page.getByRole('img', { name: 'A sunny garden bed' });
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(240);
  await noSeriousProblems(page);

  // An outside link found in the file asks first, and cannot vouch for the address.
  await page.getByRole('link', { name: 'the garden guide' }).click();
  await expect(page.getByRole('dialog').getByText('https://garden.example/guide')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('LifeLink has not checked it.')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Stay here' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // A link to a place on another page of the same file.
  await page.getByRole('link', { name: 'watering' }).click();
  await h1(page, 'Watering');
  await expect(page.getByText('Paragraph 21.')).toBeInViewport();

  await page.getByText('Paragraph 12.').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90));
  await page.waitForTimeout(700);
  await page.goto('./#/');
  await page.reload();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await main(page).getByRole('link', { name: /^Growing vegetables at home/ }).click();
  await page.getByRole('link', { name: 'Continue on page 2' }).click();
  await expect(page.getByText('Paragraph 12.')).toBeInViewport();
  await expect(page.getByText('Paragraph 2.')).not.toBeInViewport();

  await page.getByRole('link', { name: 'Growing vegetables at home' }).click();
  await page.getByRole('button', { name: 'Remove this file' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove this file' }).click();
  await expect(page.getByText('No files yet.')).toBeVisible();
  await page.goto('./#/learn/mine');
  await expect(page.getByText('Nothing here yet')).toBeVisible();
});

test('a hostile file can neither act, load nor imitate LifeLink', async ({ page }) => {
  await firstRun(page);
  await choose(page, hostileBook, 'evil.epub');
  await h1(page, '<img src=x onerror=window.pwned=1>');
  await page.getByRole('link', { name: 'Start reading' }).click();
  await expect(page.getByText('Last words')).toBeVisible();
  await expect(page.getByText('Inside the form')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as { pwned?: number }).pwned)).toBeUndefined();
  const doc = page.locator('.ll-doc');
  await expect(doc.locator('script, style, svg, math, iframe, object, embed, form, input, button, video, audio, link, meta, base, [style], [class], [onclick], [src]')).toHaveCount(0);
  await expect(page.locator('#root')).toHaveCount(1);
  // Every link in it stays inside this file. The shared `test` also fails on any request elsewhere.
  for (const a of await doc.locator('a[href]').all()) expect(await a.getAttribute('href')).toMatch(/^#\/learn\/file\//);
  for (const a of await doc.locator('a[href]').all()) await a.click({ noWaitAfter: true }).then(() => page.keyboard.press('Escape'));
  await h1(page, 'Page <b onmouseover=window.pwned=1>');
});

test('opens a cartridge, and explains files it cannot open', async ({ page }) => {
  await firstRun(page);
  await choose(page, cartridge, 'fractions.imscc');
  await h1(page, 'Fractions for cooking');
  await expect(page.getByText('1 quiz or activity from the original course')).toBeVisible();
  await choose(page, [{ name: '../x.html', data: 'x' }], 'x.zip');
  await expect(page.getByText('This file is built in an unsafe way')).toBeVisible();
  await noSeriousProblems(page);
  await choose(page, [{ name: 'index.html', data: new Uint8Array(100 * 1024 * 1024), claim: { size: 900 } }], 'bomb.zip');
  await expect(page.getByText('This file unpacks to far more than it should')).toBeVisible();
  await main(page).locator('input[type=file]').setInputFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') });
  await expect(page.getByText('This is a PDF.')).toBeVisible();
  await expect(main(page).getByRole('link', { name: /Fractions for cooking/ })).toBeVisible();
});

test('private notes need the passcode, and unsaved words survive locking', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/learn/item/qld-using-email');
  await page.getByRole('link', { name: 'My private notes' }).click();
  await page.getByLabel('Your notes').fill('Ask Sam about attachments');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByLabel('Your notes').fill('Ask Sam about attachments and folders');
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await expect(page.getByText('Ask Sam')).toHaveCount(0);
  await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByRole('button', { name: 'Unlock' }).click();
  await expect(page.getByLabel('Your notes')).toHaveValue('Ask Sam about attachments and folders');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.goto('./#/learn/notes');
  await expect(page.getByRole('link', { name: /Emails.*attachments and folders/ })).toBeVisible();
  await noSeriousProblems(page);
});

test('export and delete include everything in Learn', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await choose(page, honestBook, 'garden.epub');
  await page.getByRole('link', { name: 'My private notes' }).click();
  await page.getByLabel('Your notes').fill('Plant in spring');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await page.getByRole('link', { name: 'Start reading' }).click();
  await h1(page, 'Choosing a place');
  await page.goto('./#/me/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const data = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  const { stores } = data.modules.learn;
  expect(data.complete).toBe(true);
  expect(stores.notes[0].value.text).toBe('Plant in spring');
  expect(stores.progress[0].value).toMatchObject({ title: 'Growing vegetables at home', page: 0 });
  expect(stores.files).toHaveLength(1);
  expect(stores.pages).toHaveLength(2);
  expect(stores.pictures[0].value.type).toBe('image/png');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything now' }).click();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
  const left = await page.evaluate(() => new Promise<number[]>((done) => {
    const open = indexedDB.open('lifelink');
    open.onsuccess = () => {
      const tx = open.result.transaction(['standard', 'private']);
      const counts = ['standard', 'private'].map((s) => tx.objectStore(s).count());
      tx.oncomplete = () => { open.result.close(); done(counts.map((c) => c.result)); };
    };
  }));
  expect(left).toEqual([0, 0]);
});

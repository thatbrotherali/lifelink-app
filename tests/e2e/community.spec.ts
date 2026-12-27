import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expect, firstRun, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
const h1 = (page: Page, name: string | RegExp) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
const download = async (page: Page, button: string) => {
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).click();
  const file = await waiting;
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') };
};
const soon = () => {
  const d = new Date(Date.now() + 2 * 24 * 3_600_000);
  return `${d.toISOString().slice(0, 10)}T18:30`;
};

test('an event: made, exported to a calendar, passed on as a file, and opened by another member', async ({ page, browser, baseURL }) => {
  await firstRun(page);
  await page.goto('./#/community');
  await expect(page.getByText('you cannot see other people’s activity here')).toBeVisible();
  await expect(page.getByText('Nothing here yet')).toBeVisible();
  await page.getByRole('link', { name: 'Event', exact: true }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Write something here first.')).toBeVisible();
  await expect(page.getByLabel('Title')).toBeFocused();
  await page.getByLabel('Title').fill('Choir practice');
  await page.getByLabel('Starts').fill(soon());
  await page.getByLabel('Place').fill('Church hall');
  await page.getByRole('button', { name: 'Save' }).click();
  await h1(page, 'Choir practice');
  const ics = await download(page, 'Save calendar file');
  expect(ics.name).toBe('Choir practice.ics');
  expect(ics.text).toMatch(/BEGIN:VEVENT\r\nUID:[\da-f-]{36}\r\nDTSTAMP:\d{8}T\d{6}Z\r\nDTSTART:\d{8}T\d{6}Z\r\nSUMMARY:Choir practice\r\nLOCATION:Church hall/);
  const file = await download(page, 'Save LifeLink file');
  expect(file.name).toBe('Choir practice.lifelink.json');
  expect(JSON.parse(file.text)).toMatchObject({ from: 'Amina Osei', content: { title: 'Choir practice' } });
  await page.getByLabel(/^Include my name/).uncheck();
  expect(JSON.parse((await download(page, 'Save LifeLink file')).text).from).toBe('');
  await page.goto('./#/');
  await expect(page.getByRole('main').getByRole('link', { name: /^Choir practice/ })).toBeVisible();

  const other = await browser.newContext({ baseURL });
  const ben = await other.newPage();
  await firstRun(ben, { name: 'Ben' });
  await ben.goto('./#/community/add');
  await ben.getByTestId('code-file').setInputFiles({ name: file.name, mimeType: 'application/json', buffer: Buffer.from(file.text) });
  await expect(ben.getByText('From Amina Osei, not verified')).toBeVisible();
  await ben.goto('./#/community');
  await expect(ben.getByText('Nothing here yet')).toBeVisible(); // Looking keeps nothing.
  await ben.goto('./#/community/add');
  await ben.getByTestId('code-file').setInputFiles({ name: file.name, mimeType: 'application/json', buffer: Buffer.from(file.text) });
  await ben.getByRole('button', { name: 'Keep it on this device' }).click();
  await h1(ben, 'Choir practice');
  await expect(ben.getByText('LifeLink cannot check who made it or whether it is true.')).toBeVisible();
  await expect(ben.getByRole('link', { name: 'Edit' })).toHaveCount(0);
  await ben.goto('./#/community');
  await expect(ben.getByRole('link', { name: /Choir practice/ })).toContainText('From Amina Osei, not verified');
  await other.close();
});

test('hostile and wrong files are refused, and text is never treated as HTML', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/community/add');
  const give = (text: string) => page.getByTestId('code-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await give('x'.repeat(70_000));
  await expect(page.getByText('This is far larger than anything LifeLink makes')).toBeVisible();
  await give('<html>');
  await expect(page.getByText('This is not a LifeLink event')).toBeVisible();
  await page.getByLabel('Or paste a code').fill('lifelink:contact?v=1&name=A&code=B');
  await page.getByRole('button', { name: 'Open the code' }).click();
  await expect(page.getByText('This is a LifeLink card.')).toBeVisible();
  const nasty = '<img src=x onerror="window.pwned=1">';
  await give(JSON.stringify({ format: 'lifelink-community', version: 1, id: '3f0c9a52-7c1e-4b8e-9d54-0a1b2c3d4e5f', from: nasty, content: { kind: 'offer', title: nasty, direction: 'offer', details: nasty, contact: 'javascript:alert(1)' } }));
  await page.getByRole('button', { name: 'Keep it on this device' }).click();
  await h1(page, nasty);
  await expect(main(page).locator('img, a[href^="javascript"]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined();
});

test('a proposal shows both sides and can be changed', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/community/new/proposal');
  await page.getByLabel('Title').fill('A bench by the bus stop');
  await page.getByLabel(/^For/).fill('People can rest\n\nIt is cheap');
  await page.getByLabel(/^Against/).fill('Less room to walk');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('region').or(main(page)).getByText('It is cheap')).toBeVisible();
  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByLabel(/^For/)).toHaveValue('People can rest\nIt is cheap');
  await page.getByLabel(/^Open questions/).fill('Who mends it?');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Who mends it?')).toBeVisible();
});

test('a poll in one room, and with codes from another device', async ({ page, browser, baseURL }) => {
  await firstRun(page);
  await page.goto('./#/community/new/poll');
  await page.getByLabel('Question').fill('Tea or coffee?');
  await page.getByLabel(/^Answers to choose from/).fill('Tea');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Give at least two answers')).toBeVisible();
  await page.getByLabel(/^Answers to choose from/).fill('Tea\nCoffee');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(main(page).getByText('An informal count, not an election.').first()).toBeVisible();
  const address = page.url();
  const poll = await page.getByRole('img', { name: 'Code that holds “Tea or coffee?”' }).screenshot({ scale: 'css' });
  await page.getByRole('link', { name: 'Ask people in this room' }).click();
  for (const choice of ['Tea', 'Coffee', 'Tea']) {
    await page.getByRole('button', { name: 'I am ready to answer' }).click();
    await page.getByLabel(choice).check();
    await page.getByRole('button', { name: 'Save my answer' }).click();
    await expect(page.getByRole('heading', { name: 'Thank you, your answer is saved' })).toBeFocused();
  }
  await expect(page.getByText('3 answers so far')).toBeVisible();
  await page.getByRole('link', { name: 'End and show the count' }).click();
  const results = main(page).locator('.community-results');
  await expect(results).toHaveText('Tea2Coffee1');

  // The other member reads the code from a picture of the screen, and gives an answer code back the same way.
  const other = await browser.newContext({ baseURL });
  const ben = await other.newPage();
  await firstRun(ben, { name: 'Ben' });
  await ben.goto('./#/community/add');
  await ben.getByTestId('code-picture').setInputFiles({ name: 'poll.png', mimeType: 'image/png', buffer: poll });
  await ben.getByRole('button', { name: 'Keep it on this device' }).click();
  await h1(ben, 'Tea or coffee?');
  await ben.getByLabel('Coffee').check();
  await ben.getByRole('button', { name: 'Make my answer code' }).click();
  const answer = await ben.getByRole('img', { name: 'Code that holds your answer' }).screenshot({ scale: 'css' });
  await other.close();

  expect(page.url()).toBe(address);
  for (let i = 0; i < 2; i++) await page.getByTestId('code-picture').setInputFiles({ name: 'answer.png', mimeType: 'image/png', buffer: answer });
  await expect(results).toHaveText('Tea2Coffee2');
  await page.getByLabel('Or paste answer codes').fill('lifelink:answer?v=1&p=x&h=y&c=1&n=000000000000');
  await page.getByRole('button', { name: 'Add to the count' }).click();
  await expect(page.getByText('One of these codes belongs to a different poll.')).toBeVisible();
  await page.getByRole('button', { name: 'Start the count again' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete the answers' }).click();
  await expect(results).toHaveText('Tea0Coffee0');
});

test('examples are marked Demo everywhere, cannot be shared, and go in one step', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/community');
  await page.getByRole('button', { name: 'Show examples' }).click();
  await expect(main(page).locator('.community-list .ll-tag--demo')).toHaveCount(3);
  await page.getByRole('link', { name: /^Garden morning/ }).click();
  await expect(page.getByText('This is a made-up example.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Send it on' })).toHaveCount(0);
  await page.goto('./#/');
  await expect(page.getByRole('main').getByRole('link', { name: /^Choir practice/ })).toHaveCount(0);
  await page.goto('./#/community');
  await page.getByRole('button', { name: 'Remove the examples' }).click();
  await expect(page.getByText('Nothing here yet')).toBeVisible();
});

test('volunteering leads to Local works, and an offer from before still opens and can be changed', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/community');
  await expect(main(page).getByRole('link', { name: /^Give or find help/ })).toHaveAttribute('href', '#/works');
  await page.goto('./#/community/new/offer');
  await expect(main(page).getByRole('link', { name: 'Post a work' })).toHaveAttribute('href', '#/works/new');
  // As the version before kept it.
  const id = '3f0c9a52-7c1e-4b8e-9d54-0a1b2c3d4e5f';
  await page.evaluate((key) => new Promise<void>((done) => {
    const r = indexedDB.open('lifelink');
    r.onsuccess = () => { const tx = r.result.transaction('standard', 'readwrite'); tx.objectStore('standard').put({ store: 'community/items', key, value: { content: { kind: 'offer', title: 'Help in the library', direction: 'need' }, addedAt: '2026-12-20T00:00:00.000Z' } }); tx.oncomplete = () => { r.result.close(); done(); }; };
  }), id);
  await page.goto(`./#/community/item/${id}`);
  await h1(page, 'Help in the library');
  await expect(main(page).getByRole('link', { name: 'Post a work' })).toBeVisible();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('When').fill('Mondays');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(main(page).getByText('Mondays')).toBeVisible();
});

test('a proposal is not lost when the page is left', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/community/new/proposal');
  await page.getByLabel('Title').fill('A bench by the bus stop');
  await main(page).getByRole('link', { name: 'Community' }).click();
  await main(page).getByRole('link', { name: 'Proposal' }).click();
  await expect(page.getByLabel('Title')).toHaveValue('A bench by the bus stop');
  await page.getByRole('button', { name: 'Save' }).click();
  await h1(page, 'A bench by the bus stop');
  await page.goto('./#/community/new/proposal');
  await expect(page.getByLabel('Title')).toHaveValue('');
});

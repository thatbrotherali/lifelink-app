import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
const press = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name, exact: typeof name === 'string' }).click();
async function calm(page: Page, where: string, filled = 1) {
  await expect.soft(page.locator('main .ll-button--primary:visible'), `${where}: filled buttons`).toHaveCount(filled);
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${where} scrolls sideways`).toBeLessThanOrEqual(0);
}
const day = (back: number) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
async function queensland(page: Page) {
  await page.goto('./#/services/place');
  await main(page).getByLabel('Country').selectOption('AU');
  await main(page).getByLabel(/State|Region|territory/i).selectOption('AU-QLD');
  await main(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(/#\/services$/);
}

test('someone who has never asked for help: says how things are once, and sees what comes first, from whom and by when', async ({ page }) => {
  test.slow();
  await firstRun(page, { name: 'Amina', passcode: PASSCODE });
  await queensland(page);
  await page.goto('./#/services');
  await main(page).getByRole('link', { name: /What I am due/ }).click();
  await main(page).getByRole('link', { name: 'Say how things are' }).click();
  await press(page, 'I am a citizen of the country I live in');
  await expect(main(page).getByRole('heading', { name: 'Are you safe where you are?' })).toBeFocused();
  // Not safe: help first, and the answer is not kept.
  await press(page, 'No');
  await expect(main(page).getByRole('link', { name: 'Show me who can help' })).toHaveAttribute('href', '#/services/events/support');
  await calm(page, 'unsafe');
  await press(page, 'Go on with the questions');
  await press(page, 'I could lose it, or cannot pay for it');
  await press(page, 'Not enough, or not every day');
  await press(page, 'It does not reach to the end');
  await press(page, 'Skip');
  await press(page, 'I have what I need');
  await press(page, 'I want work, or better work');
  await press(page, '22 to 66');
  await main(page).getByRole('checkbox', { name: 'I rent my home' }).check();
  await main(page).getByRole('checkbox', { name: 'I was dismissed from my job, and it was not fair' }).check();
  await calm(page, 'several');
  await press(page, 'Go on');
  await main(page).getByLabel(/My job ended on/).fill(day(10));
  await press(page, 'See where I stand');

  await expect(main(page).getByText('Citizen of Australia')).toBeVisible();
  await expect(main(page).getByRole('heading', { name: 'First: nothing gets worse' })).toBeVisible();
  await expect(main(page).getByRole('heading', { name: 'Emergency relief' })).toBeVisible();
  await calm(page, 'stand');
  await main(page).getByRole('link', { name: /All that I may be due/ }).click();
  await main(page).getByRole('link', { name: /Unfair dismissal.*Last day:/ }).click();
  await expect(main(page).getByRole('link', { name: 'Call 1300 799 675' })).toHaveAttribute('href', 'tel:1300799675');
  await calm(page, 'one thing');
  await press(page, 'Not for me');

  // Asked, refused, and what then.
  await page.goto('./#/record/due');
  await expect(main(page).getByText('Put aside')).toBeVisible();
  await calm(page, 'list', 0);
  await main(page).getByRole('link', { name: /JobSeeker Payment/ }).click();
  await press(page, 'I have asked for it');
  await expect(main(page).getByText(/Nothing heard by/)).toBeVisible();
  await press(page, 'They said no');
  await expect(main(page).getByText(/look at it again/)).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'How to ask for a review' })).toBeVisible();
  await calm(page, 'refused');

  // The page to show holds what was chosen, and nothing about safety.
  await page.goto('./#/record/stand/paper');
  const sheet = main(page).getByRole('article');
  await expect(sheet.getByText('Citizen of Australia')).toBeVisible();
  await expect(sheet.getByText(/JobSeeker Payment.*refused/)).toBeVisible();
  await expect(sheet).not.toContainText(/safe where/);
  await main(page).getByRole('checkbox', { name: 'Food' }).uncheck();
  await expect(sheet).not.toContainText('Not every day');
  await calm(page, 'paper');

  // Home says only that there is a next step. Locked, nothing can be read.
  await page.goto('./#/');
  await expect(main(page)).not.toContainText(/JobSeeker|dismiss|Food/);
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await page.goto('./#/record/stand');
  await expect(main(page)).not.toContainText('Citizen');
  const raw = await page.evaluate(async () => {
    const out: string[] = [];
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(name!); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      for (const s of db.objectStoreNames) out.push(JSON.stringify(await new Promise((ok) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); })));
      db.close();
    }
    return out.join('');
  });
  expect(raw).not.toMatch(/"citizen"|dismissed/);
});

test('someone whose place here is not settled sees what is open to everyone, and a bed first', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await queensland(page);
  await page.goto('./#/record/stand/tell/who');
  await press(page, 'Something else, or it is not decided yet');
  await main(page).getByRole('link', { name: /^Home/ }).click();
  await press(page, 'I have nowhere safe to sleep tonight');
  await expect(main(page).getByRole('heading', { name: 'First: food and a safe place for tonight' })).toBeVisible();
  await expect(main(page).getByRole('heading', { name: 'A bed tonight' })).toBeVisible();
  await page.goto('./#/record/due');
  await expect(main(page).getByText(/open to everyone here/)).toBeVisible();
  await expect(main(page)).not.toContainText('JobSeeker');
});

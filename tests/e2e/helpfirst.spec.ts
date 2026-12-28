import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
async function clean(page: Page, where: string) {
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), where).toBeLessThanOrEqual(0);
  expect.soft(await page.locator('main .ll-button--primary:visible').count(), `${where}: filled buttons`).toBeLessThanOrEqual(1);
}

test('help comes before a name', async ({ page }) => {
  await page.goto('./');
  await clean(page, 'welcome');
  await page.getByRole('button', { name: 'I need help now' }).click();
  await expect(main(page).getByRole('link', { name: 'A place to live' })).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Someone to ask' })).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Chats' })).toHaveCount(0);
  // What needs a private space is not offered to someone who has none.
  await expect(main(page).getByRole('link', { name: /What I am due/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'SOS' })).toBeVisible();
  await clean(page, 'help without a name');
  await main(page).getByRole('link', { name: 'Food', exact: true }).click();
  await expect(main(page).getByRole('heading', { level: 1, name: 'Food' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to setting up' }).click();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
});

test('a request of one’s own is followed from asking to the answer', async ({ page }) => {
  test.slow();
  await firstRun(page, { passcode: PASSCODE });
  // Seen on the dark plate, in light mode too.
  const help = main(page).getByRole('link', { name: 'I need help today' });
  expect(await help.evaluate((e) => getComputedStyle(e).color === getComputedStyle(e.closest('.home__circle')!).color)).toBe(true);
  await help.click();
  await main(page).getByRole('link', { name: /What I am due/ }).click();
  await main(page).getByRole('link', { name: 'Track something I asked for' }).click();
  await main(page).getByRole('button', { name: 'Keep track of it' }).click();
  await expect(main(page).getByText('Write what you asked for.')).toBeVisible();
  await main(page).getByLabel(/What did you ask for/).fill('Mould in the bedroom');
  await main(page).getByLabel(/Who did you ask/).fill('Riverside Homes');
  await clean(page, 'asking');
  await main(page).getByRole('button', { name: 'Keep track of it' }).click();
  await expect(main(page).getByRole('heading', { level: 1, name: 'Mould in the bedroom' })).toBeVisible();
  await expect(main(page).getByText(/Nothing heard by/)).toBeVisible();
  await main(page).getByLabel(/Their number for your case/).fill('RH-2041');
  await main(page).getByLabel(/Where is it now/).selectOption('needs');
  await expect(main(page).getByText(/They need something from you/).first()).toBeVisible();
  await clean(page, 'one request');
  await main(page).getByRole('button', { name: 'They said no' }).click();
  await expect(main(page).getByText(/Ask for the reason in writing/)).toBeVisible();
  await expect(main(page).getByLabel(/Their number for your case/)).toHaveValue('RH-2041');
  await main(page).getByRole('link', { name: 'What I am due' }).click();
  await expect(main(page).getByRole('link', { name: /Mould in the bedroom.*RH-2041/ })).toBeVisible();
  // Its name is as private as the rest.
  const item = await main(page).getByRole('link', { name: /Mould in the bedroom/ }).getAttribute('href');
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await page.goto(`./${item}`);
  await expect(main(page).getByLabel('Passcode')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Mould');
  expect(await page.title()).not.toContain('Mould');
  await main(page).getByLabel('Passcode').fill(PASSCODE);
  await page.keyboard.press('Enter');
  await main(page).getByRole('button', { name: 'Delete this' }).click();
  await main(page).getByRole('button', { name: 'Delete it' }).click();
  await expect(page).toHaveURL(/#\/record\/due$/);
  await expect(main(page)).not.toContainText('Mould');
});

test('someone helps: what for, seen on Home, and the private space locks when they go', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/record/helper');
  await clean(page, 'helper');
  await main(page).getByRole('button', { name: 'Start together' }).click();
  await main(page).getByLabel('Who is helping you?').fill('Grace');
  await main(page).getByRole('checkbox', { name: 'Choosing my place' }).check();
  await main(page).getByRole('button', { name: 'Start together' }).click();
  await expect(main(page).getByRole('heading', { name: 'Grace is helping you' })).toBeVisible();
  await clean(page, 'helping');
  await page.goto('./#/');
  await main(page).getByRole('link', { name: 'See, or finish' }).click();
  await expect(page.getByRole('button', { name: 'Lock private space' })).toBeVisible();
  await main(page).getByRole('button', { name: 'We have finished' }).click();
  await expect(page.getByRole('button', { name: 'Lock private space' })).toHaveCount(0);
  await expect(main(page).getByText('Who has helped me')).toBeVisible();
  await main(page).getByRole('button', { name: 'Remove Grace' }).click();
  await expect(main(page).getByText('Who has helped me')).toHaveCount(0);
});

test('the four steps: help is open without proof, and nothing claims a confirmed citizen', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/record/stand/tell/papers');
  await main(page).getByRole('button', { name: 'I am missing papers that show who I am' }).click();
  const steps = main(page).getByRole('region', { name: 'What is open to me' }).getByRole('listitem');
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(1)).toHaveAttribute('data-state', 'open');
  await expect(steps.nth(2)).toHaveAttribute('data-state', 'next');
  await expect(steps.nth(3)).toHaveAttribute('data-state', 'later');
  await expect(steps.nth(2).getByRole('link', { name: 'Help with my papers' })).toHaveAttribute('href', '#/services/topic/documents');
  await clean(page, 'stand');
});

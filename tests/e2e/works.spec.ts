import type { Browser, Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
const h1 = (page: Page, name: string) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

/** Someone else, on a device of their own. */
async function person(browser: Browser, name: string, passcode?: string): Promise<Page> {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], viewport: { width: 390, height: 844 }, baseURL: `http://localhost:${process.env.E2E_PORT ?? 4319}/` });
  const page = await context.newPage();
  await firstRun(page, { name, passcode });
  return page;
}
/** Copies the link shown on the page, as someone would to send it by any messenger. */
async function copied(page: Page): Promise<string> {
  await main(page).getByRole('button', { name: 'Copy the link' }).first().click();
  await expect(page.getByText('Copied')).toBeVisible();
  return page.evaluate(() => navigator.clipboard.readText());
}
const visit = async (page: Page, link: string) => { await page.goto('about:blank'); await page.goto(link); };

test('a work is posted, taken, done and confirmed between two devices, and becomes part of a CV', async ({ browser }) => {
  test.slow();
  const olu = await person(browser, 'Olu Organiser');
  await olu.goto('./#/works/new');
  await olu.getByRole('button', { name: 'Make it ready to share' }).click();
  await expect(olu.getByLabel('What needs doing')).toBeFocused();
  await olu.getByLabel('What needs doing').fill('Clean up the creek');
  await olu.getByLabel('More about it').fill('Bring gloves.\nWe have bags.');
  await olu.getByLabel('Where', { exact: true }).fill('River Park');
  await olu.getByLabel('Hours for each person').fill('3');
  await olu.getByLabel('Skills that help').fill('Lifting, Teamwork');
  await olu.getByLabel('How to reach you').fill('olu@example.org');
  await olu.getByRole('button', { name: 'Make it ready to share' }).click();
  await h1(olu, 'Clean up the creek');
  await expect(main(olu).getByText('Not stated. Ask before you start.')).toBeVisible();
  const work = await copied(olu);
  expect(work).toContain('#/works/open/w1.');

  const amina = await person(browser, 'Amina Osei', PASSCODE);
  // One changed letter in what was signed, and it is not trusted.
  await visit(amina, work.replace(/.{6}$/, 'AAAAAA'));
  await expect(main(amina).getByText(/Do not trust this|The link is not complete/)).toBeVisible();
  await visit(amina, work);
  await expect(main(amina).getByText('Bring gloves.')).toBeVisible();
  await amina.getByRole('button', { name: 'Keep it' }).click();
  await amina.getByRole('button', { name: 'Put me down' }).click();
  await amina.getByLabel('How they can reach you').fill('0400 000 000');
  await amina.getByRole('dialog').getByRole('button', { name: 'Put me down' }).click();
  await expect(main(amina).getByText('Olu Organiser does not know yet. Send them your answer.')).toBeVisible();
  const claim = await copied(amina);

  await visit(olu, claim);
  await expect(main(olu).getByText('Amina Osei wants to help')).toBeVisible();
  await olu.getByRole('button', { name: 'Add to my list' }).click();
  await expect(main(olu).getByText('Who is down: 1 of 1')).toBeVisible();
  await olu.getByLabel('Hours Amina Osei worked').fill('2.5');
  await olu.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(main(olu).getByText('2.5 hours confirmed.')).toBeVisible();
  await main(olu).getByRole('button', { name: 'Copy the link' }).last().click();
  const done = await olu.evaluate(() => navigator.clipboard.readText());
  expect(done).toContain('#/works/open/d1.');

  // Shown to someone else, it can be checked but not kept.
  await visit(olu, done);
  await expect(main(olu).getByText('This confirmation is genuine')).toBeVisible();

  await visit(amina, done);
  await amina.getByRole('button', { name: 'Put it in my record' }).click();
  await expect(main(amina).getByText('2.5 hours confirmed')).toBeVisible();
  await amina.getByRole('link', { name: 'Open my record' }).click();
  await main(amina).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await amina.getByRole('button', { name: 'Unlock' }).click();
  await expect(main(amina).locator('[data-part=work]').getByText('1 thing achieved')).toBeVisible();
  await main(amina).getByRole('link', { name: /My CV/ }).click();
  const sheet = main(amina).getByRole('article', { name: 'Your CV' });
  await expect(sheet.getByText('Clean up the creek')).toBeVisible();
  await expect(sheet.getByText('Lifting, Teamwork')).toBeVisible();
  await main(amina).getByRole('checkbox', { name: /Clean up the creek, confirmed by/ }).uncheck();
  await expect(sheet.getByText('Clean up the creek')).toHaveCount(0);
  await olu.context().close();
  await amina.context().close();
});

test('my record: a look, a goal, a next step, and nothing readable while locked', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.getByRole('navigation', { name: 'You and your community' }).getByRole('link', { name: 'My record' }).click();
  await main(page).getByRole('link', { name: 'Take a first look Safety' }).click();
  const answer = (question: string, reply: string) => main(page).getByRole('group', { name: question }).or(main(page).getByRole('radiogroup', { name: question })).getByRole('radio', { name: reply, exact: true }).check();
  await answer('I feel safe where I live', 'Yes');
  await answer('My important papers are safe, and I can find them', 'No');
  await page.getByRole('button', { name: 'Keep my answers' }).click();
  await expect(main(page).getByText('1 of 2 things in place.')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Find help with papers' })).toHaveAttribute('href', '#/services/topic/documents');
  await page.getByRole('button', { name: 'Add a goal' }).click();
  await page.getByLabel('What do you want to reach?').fill('Put my papers in one place');
  await page.getByLabel('Steps').fill('Buy a folder\nFind my birth certificate');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await main(page).getByRole('checkbox', { name: 'Buy a folder' }).click();
  await expect(main(page).getByRole('checkbox', { name: 'Buy a folder' })).toBeChecked();
  await page.goto('./#/record');
  await expect(main(page).locator('[data-part=safety]').getByRole('link', { name: 'Find my birth certificate' })).toBeVisible();
  await page.goto('./#/record/area/safety');
  await page.getByRole('button', { name: /I reached it/ }).click();
  await expect(main(page).getByRole('heading', { name: 'What you have done' })).toBeVisible();
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await expect(main(page).getByText('Put my papers in one place')).toHaveCount(0);
});

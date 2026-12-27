import AxeBuilder from '@axe-core/playwright';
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
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await main(page).getByRole('button', { name: 'Copy the link' }).first().click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('#/works/open/');
  return page.evaluate(() => navigator.clipboard.readText());
}
const visit = async (page: Page, link: string) => { await page.goto('about:blank'); await page.goto(link); };

/** JOURNEY rules 1 and 12: one main action, nothing for axe to find, nothing wider than the screen. */
async function calm(page: Page, where: string, filled = 1) {
  await expect.soft(page.locator('main .ll-button--primary:visible'), `${where}: filled buttons`).toHaveCount(filled);
  await page.waitForTimeout(600); // The rings and the tick settle.
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${where} scrolls sideways`).toBeLessThanOrEqual(0);
}
const press = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name }).click();
/** What the browser itself keeps, as someone with the device could read it. */
const kept = (page: Page) => page.evaluate(() => new Promise<string>((done) => {
  const r = indexedDB.open('lifelink');
  r.onsuccess = () => { const q = r.result.transaction('standard').objectStore('standard').getAll(); q.onsuccess = () => { r.result.close(); done(JSON.stringify(q.result)); }; };
}));

test('from a posted work to a CV that proves it, between two devices', async ({ browser }) => {
  test.setTimeout(150_000);
  const olu = await person(browser, 'Olu Organiser');
  await olu.goto('./#/works');
  await expect(main(olu).getByText('Nothing is listed yet')).toBeVisible();
  await main(olu).getByRole('link', { name: 'Post the first one' }).click();
  await press(olu, 'Make it ready to send');
  await expect(olu.getByLabel('What needs doing')).toBeFocused();
  await olu.getByLabel('What needs doing').fill('Clean up the creek');
  await olu.getByLabel('Where', { exact: true }).fill('River Park');
  await olu.getByLabel('How to reach you').fill('olu@example.org');
  await expect(main(olu).getByText('People will also read: Voluntary, 2 hours, 1 person needed, organised by Olu Organiser, safety and insurance not stated.')).toBeVisible();
  // A mistake among the details opens them.
  await main(olu).getByText('More details').click();
  await olu.getByLabel('Hours for each person').fill('99');
  await olu.getByLabel('Skills that help').fill('Lifting, Teamwork');
  await main(olu).getByText('More details').click();
  await press(olu, 'Make it ready to send');
  await expect(olu.getByLabel('Hours for each person')).toBeFocused();
  await olu.getByLabel('Hours for each person').fill('3');
  await press(olu, 'Make it ready to send');
  await h1(olu, 'Clean up the creek');
  await expect(main(olu).getByText('Not stated. Ask before you start.')).toBeVisible();
  await expect(main(olu).getByRole('heading', { name: 'Nobody has joined yet', exact: true })).toBeVisible();
  await calm(olu, 'posted');
  const work = await copied(olu);
  expect(work).toContain('#/works/open/w1.');
  await expect(main(olu).getByText('You passed it on. Nobody has joined yet')).toBeVisible();
  await expect(main(olu).getByText(/^You copied the link on .* LifeLink cannot see whether you sent it\.$/)).toBeVisible();

  const amina = await person(browser, 'Amina Osei');
  // One changed letter in what was signed, and it is not trusted.
  await visit(amina, work.replace(/.{6}$/, 'AAAAAA'));
  await expect(main(amina).getByText('This could not be checked')).toBeVisible();
  await expect(main(amina).getByText(/Do not trust this|The link is not complete/)).toBeVisible();
  await calm(amina, 'broken link');
  await visit(amina, work);
  await h1(amina, 'Clean up the creek');
  await calm(amina, 'work from a link');
  // One button keeps it and puts the member down.
  await press(amina, 'I will help');
  await amina.getByRole('dialog').getByRole('button', { name: 'I will help' }).click();
  await expect(main(amina).getByText('You are helping. Now tell Olu Organiser')).toBeVisible();
  await expect(main(amina).getByRole('button', { name: 'I did it' })).toHaveCount(0);
  await calm(amina, 'tell them');
  const claim = await copied(amina);
  await expect(main(amina).getByRole('heading', { name: 'You are helping. Waiting for Olu Organiser' })).toBeVisible();
  await calm(amina, 'waiting');

  await visit(olu, claim);
  await h1(olu, 'Amina Osei wants to help');
  await calm(olu, 'answer');
  await press(olu, 'Add Amina Osei');
  await expect(main(olu).getByText('Who is helping: 1 of 1')).toBeVisible();
  await expect(main(olu).getByRole('heading', { name: 'Amina Osei is helping' })).toBeVisible();
  await calm(olu, 'someone is down');

  await press(amina, 'I did it');
  await expect(main(amina).getByRole('heading', { name: 'You did it. Now ask Olu Organiser to confirm' })).toBeFocused();
  const asking = await copied(amina);
  await expect(main(amina).getByText('Waiting for Olu Organiser to confirm your hours')).toBeVisible();
  await calm(amina, 'asked');

  await visit(olu, asking);
  await h1(olu, 'Amina Osei says it is done');
  await olu.getByLabel('Hours Amina Osei worked').fill('2.5');
  await olu.getByLabel('What it did').fill('12 bags of rubbish are out');
  await calm(olu, 'confirm');
  await press(olu, 'Confirm 2.5 hours');
  await expect(main(olu).getByText('Confirmed. Now send it to Amina Osei')).toBeVisible();
  await calm(olu, 'proof');
  const done = await copied(olu);
  expect(done).toContain('#/works/open/d1.');
  await expect(main(olu).getByRole('heading', { name: 'Done: 2.5 hours confirmed' })).toBeVisible();
  await calm(olu, 'organiser finished');

  // Shown to someone else, it can be checked but not kept.
  await visit(olu, done);
  await h1(olu, 'This confirmation is genuine');

  // Opening the link is all it takes. The passcode comes now, on the same page, with what it is for.
  await visit(amina, done);
  await expect(main(amina).getByRole('heading', { name: '2.5 hours, confirmed by Olu Organiser' })).toBeFocused();
  await expect(main(amina).getByText('Waiting for your record')).toBeVisible();
  await expect(main(amina).getByText('What it did: 12 bags of rubbish are out')).toBeVisible();
  await calm(amina, 'finish');
  await main(amina).getByRole('link', { name: 'See my CV' }).click();
  await expect(main(amina).getByRole('heading', { name: 'Your 2.5 hours are safe. Choose a passcode to open your record' })).toBeVisible();
  await calm(amina, 'passcode');
  await main(amina).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(amina).getByLabel('Type it again').fill(PASSCODE);
  await main(amina).getByLabel('I understand that nobody can recover it').check();
  await press(amina, 'Set a passcode');
  const sheet = main(amina).getByRole('article', { name: 'Your CV' });
  await expect(sheet.getByText('Clean up the creek')).toBeVisible();
  await expect(sheet.getByText('Lifting, Teamwork')).toBeVisible();
  await calm(amina, 'CV');
  await main(amina).getByRole('checkbox', { name: /Clean up the creek, confirmed by/ }).uncheck();
  await expect(sheet.getByText('Clean up the creek')).toHaveCount(0);
  await main(amina).getByRole('link', { name: 'My record' }).click();
  await expect(main(amina).locator('[data-part=work]').getByText('1 thing achieved')).toBeVisible();
  await expect(main(amina).getByText('2.5 confirmed hours are in it')).toBeVisible();
  await calm(amina, 'record');
  await olu.context().close();
  await amina.context().close();
});

test('hours nobody waited for are asked about first, and a member can step back', async ({ browser }) => {
  test.slow();
  const olu = await person(browser, 'Olu Organiser');
  await olu.goto('./#/works/new');
  await olu.getByLabel('What needs doing').fill('Paint the shed');
  await olu.getByLabel('Where', { exact: true }).fill('River Park');
  await olu.getByLabel('How to reach you').fill('olu@example.org');
  await press(olu, 'Make it ready to send');
  // Showing the code counts as passing it on, and the code stays.
  await press(olu, 'Show a code to scan');
  await expect(main(olu).getByText('You passed it on. Nobody has joined yet')).toBeVisible();
  await expect(main(olu).getByRole('img', { name: 'Code for “Paint the shed”' })).toBeVisible();
  const work = await copied(olu);

  const amina = await person(browser, 'Amina Osei');
  await visit(amina, work);
  await press(amina, 'Keep for later');
  await expect(main(amina).getByText('You have not said yes to this yet')).toBeVisible();
  await amina.goto('./#/works');
  await expect(main(amina).getByRole('region', { name: 'Kept for later' }).getByRole('link', { name: /Paint the shed/ })).toBeVisible();
  await main(amina).getByRole('link', { name: /Paint the shed/ }).click();
  await press(amina, 'I will help');
  await amina.getByRole('dialog').getByRole('button', { name: 'I will help' }).click();
  const claim = await copied(amina);
  await visit(olu, claim);
  await press(olu, 'Add Amina Osei');
  await main(amina).getByText('More', { exact: true }).click();
  await press(amina, 'I cannot come after all');
  await expect(main(amina).getByText('You are not helping with this any more')).toBeVisible();
  const off = await copied(amina);
  await expect(main(amina).getByRole('button', { name: 'I can help after all' })).toBeVisible();
  await visit(olu, off);
  await h1(olu, 'Amina Osei cannot come after all');
  await press(olu, 'Take Amina Osei off the list');
  await expect(main(olu).getByText('Who is helping: 0 of 1')).toBeVisible();

  // The work and the answer were removed from Amina's device, and then hours arrive for it.
  await visit(olu, claim);
  await expect(main(olu).getByText('You already have this, or a newer version.')).toBeVisible();
  await press(amina, 'I can help after all');
  await amina.getByRole('dialog').getByRole('button', { name: 'I will help' }).click();
  const again = await copied(amina);
  await visit(olu, again);
  await press(olu, 'Add Amina Osei');
  await press(olu, 'It is done');
  await press(olu, 'Confirm 2 hours');
  const done = await copied(olu);
  await main(amina).getByText('More', { exact: true }).click();
  await press(amina, 'I cannot come after all');
  await main(amina).getByText('More', { exact: true }).click();
  await press(amina, 'Take it off my list');
  await visit(amina, done);
  await h1(amina, '2 hours confirmed for you');
  await expect(main(amina).getByText('You have not said on this device that you will help with this.')).toBeVisible();
  expect(await kept(amina)).not.toContain('confirmed');
  await press(amina, 'Add to my record');
  await expect(main(amina).getByRole('heading', { name: '2 hours, confirmed by Olu Organiser' })).toBeVisible();
  await olu.context().close();
  await amina.context().close();
});

test('nothing typed is lost: a draft saves itself, waits, and can be discarded', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/works/new');
  await page.getByLabel('What needs doing').fill('Mend the bench');
  await expect(main(page).getByText('Draft saved on this device')).toBeVisible();
  await page.getByLabel('Where', { exact: true }).fill('Bus stop');
  await main(page).getByRole('link', { name: 'Local works' }).click(); // At once, before the draft was saved.
  await main(page).getByRole('link', { name: /Carry on with your draft/ }).click();
  await expect(page.getByLabel('What needs doing')).toHaveValue('Mend the bench');
  await expect(page.getByLabel('Where', { exact: true })).toHaveValue('Bus stop');
  await expect(main(page).getByText('Here is the draft you left')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('What needs doing')).toHaveValue('Mend the bench');
  await press(page, 'Discard draft');
  await expect(page.getByLabel('What needs doing')).toHaveValue('');
  await page.goto('./#/works');
  await expect(main(page).getByText('Nothing is listed yet')).toBeVisible();
  await expect(main(page).getByText('Carry on with your draft')).toHaveCount(0);
});

test('my record: a look, one question at a time, a goal, and nothing readable while locked', async ({ page }) => {
  test.slow();
  await firstRun(page, { passcode: PASSCODE });
  await page.getByRole('navigation', { name: 'What you are linked to' }).getByRole('link', { name: 'My record' }).click();
  await main(page).getByRole('link', { name: 'Take a first look Safety' }).click();
  await expect(main(page).getByRole('heading', { name: 'I feel safe where I live' })).toBeVisible();
  await press(page, 'No');
  await expect(main(page).getByRole('heading', { name: 'I can stay where I live for as long as I need' })).toBeFocused();
  // Back, and another answer.
  await press(page, 'Question before');
  await expect(main(page).getByRole('button', { name: 'No' })).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'Yes');
  await press(page, 'Skip');
  // Leaving in the middle goes on where it was.
  await page.goto('./#/record');
  await page.goto('./#/record/area/safety/check');
  await expect(main(page).getByText('Question 2 of 5')).toBeVisible();
  await press(page, 'Skip');
  await press(page, 'Skip');
  await press(page, 'Skip');
  await expect(main(page).getByText('Question 5 of 5')).toBeVisible();
  await press(page, 'No');
  await expect(main(page).getByText('1 of 2 things in place.')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Find help with papers' })).toHaveAttribute('href', '#/services/topic/documents');
  await calm(page, 'area');
  await press(page, 'Add a goal');
  await page.getByLabel('What do you want to reach?').fill('Put my papers in one place');
  await page.getByLabel('Steps').fill('Buy a folder\nFind my birth certificate');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await main(page).getByRole('checkbox', { name: 'Buy a folder' }).click();
  await expect(main(page).getByRole('checkbox', { name: 'Buy a folder' })).toBeChecked();
  await page.goto('./#/record');
  await expect(main(page).locator('[data-part=safety]').getByText('Find my birth certificate')).toBeVisible();
  await expect(main(page).locator('[data-part=safety]').getByRole('link')).toHaveCount(1);
  await main(page).getByRole('link', { name: 'See safety' }).click();
  await press(page, /I reached it/);
  await expect(main(page).getByRole('heading', { name: 'You reached it: Put my papers in one place' })).toBeFocused();
  await calm(page, 'goal reached');
  await press(page, 'Not reached yet');
  await press(page, /I reached it/);
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await expect(main(page).getByText('Put my papers in one place')).toHaveCount(0);
  expect(await kept(page)).not.toContain('papers');
  await page.goto('./#/record/area/health');
  await expect(main(page).getByRole('link', { name: 'For today, open Health' })).toHaveAttribute('href', '#/wellbeing');
});

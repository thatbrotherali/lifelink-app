import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
const start = async (page: Page) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/wellbeing');
};
const pick = (page: Page, name: string) => main(page).getByRole('radio', { name, exact: true }).first().check({ force: true });

for (const [timezoneId, number, says] of [['Australia/Brisbane', '000', 'This one is a guess from your place.'], ['Etc/UTC', '112', '112 works on many mobile networks, but not everywhere.']] as const)
  test.describe(`in ${timezoneId}`, () => {
    test.use({ timezoneId });
    test(`support offers ${number}, and says how sure that is`, async ({ page }) => {
      await firstRun(page);
      await page.goto('./#/wellbeing');
      await expect(main(page).getByRole('link', { name: `Call ${number}` })).toHaveAttribute('href', `tel:${number}`);
      await expect(main(page).getByText(says)).toBeVisible();
    });
  });

test('support is there without a passcode, and the only way out says where it goes', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/wellbeing');
  await expect(main(page).getByRole('heading', { name: 'Talk to someone' })).toBeVisible();
  // The number follows the country, which here is wherever the tests run.
  const emergency = main(page).getByRole('link', { name: /^Call \d{3}$/ });
  await expect(emergency).toHaveAttribute('href', `tel:${(await emergency.innerText()).replace(/\D/g, '')}`);
  await main(page).getByRole('button', { name: 'Find a helpline' }).click();
  const link = page.getByRole('dialog').getByRole('link', { name: 'Open website' });
  await expect(link).toHaveAttribute('href', 'https://findahelpline.com/');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.getByRole('dialog').getByText('findahelpline.com')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Stay here' }).click();
});

test('an entry is kept as it is typed, survives a lock, can be changed and removed', async ({ page }) => {
  await start(page);
  await pick(page, 'Good');
  await main(page).getByRole('textbox', { name: 'Sleep, in hours' }).fill('6,5');
  await main(page).getByLabel('Note').fill('Walked by the river');
  await expect(main(page).getByText('Kept on this device.')).toBeVisible();
  await page.waitForTimeout(800); // The note waits for a pause in typing.
  await page.reload();
  await expect(main(page).getByText('Walked by the river')).toHaveCount(0);
  await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByRole('button', { name: 'Unlock' }).click();
  await expect(main(page).getByLabel('Note')).toHaveValue('Walked by the river');
  await expect(main(page).getByRole('textbox', { name: 'Sleep, in hours' })).toHaveValue('6.5');
  await expect(main(page).getByRole('radio', { name: 'Good', exact: true })).toBeChecked();
  await main(page).getByRole('button', { name: 'Clear How are you?' }).click();
  await expect(main(page).getByRole('radio', { name: 'Good', exact: true })).not.toBeChecked();

  await main(page).getByText('Show as a table').click();
  await expect(main(page).getByRole('row').nth(1)).toContainText('6.5');
  await main(page).getByRole('button', { name: 'Remove this day' }).click();
  await expect(main(page).getByText('Removed.')).toBeVisible();
  await expect(main(page).getByText('Nothing written in this time.')).toBeVisible();
  await main(page).getByRole('textbox', { name: 'Sleep, in hours' }).fill('30');
  await expect(main(page).getByText('Type a number of hours from 0 to 24.')).toBeVisible();
});

test('observations appear only when the entries support them, with the counts', async ({ page }) => {
  await start(page);
  for (let i = 0; i < 6; i++) {
    await pick(page, i < 3 ? 'Tired' : 'Lively');
    await main(page).getByRole('textbox', { name: 'Sleep, in hours' }).fill(i < 3 ? '5' : '8');
    await main(page).getByRole('button', { name: 'Day before' }).click();
  }
  await expect(main(page).getByText('You slept less on days marked tired: 5 hours on average on 3 tired days, 8 on 3 other days.')).toBeVisible();
  await expect(main(page).getByText('It does not show why something happened')).toBeVisible();
  await main(page).getByRole('radio', { name: 'Month' }).check({ force: true });
  await expect(main(page).getByRole('img', { name: /^Energy: chart/ })).toBeVisible();
});

test('words about self-harm show the support card, and send and keep nothing about it', async ({ page }) => {
  await start(page);
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await expect(main(page).getByRole('heading', { name: 'Talk to someone' })).toHaveCount(1);
  await main(page).getByLabel('Note').fill('I do not want to be here');
  await expect(main(page).getByRole('heading', { name: 'Talk to someone' })).toHaveCount(2);
  await expect(main(page).getByText('If you would like company with this')).toBeVisible();
  await page.waitForTimeout(800);
  await main(page).getByLabel('Note').fill('A quiet day');
  await expect(main(page).getByRole('heading', { name: 'Talk to someone' })).toHaveCount(1);
  expect(requests.filter((u) => !/\/(assets\/[^/?]+|favicon\.svg)$/.test(u))).toEqual([]); // Only LifeLink's own pages, fetched ahead.
});

test('people, medicines, appointments, and a summary without notes unless chosen', async ({ page }) => {
  await start(page);
  await main(page).getByLabel('Note').fill('Only for me');
  await pick(page, 'Low');
  await main(page).getByRole('button', { name: 'Add a person' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Ben Adeyemi');
  await dialog.getByLabel('Phone number').fill('+1 555 555 0101');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(main(page).getByRole('link', { name: 'Call Ben Adeyemi' })).toHaveAttribute('href', 'tel:+15555550101');

  await page.goto('./#/wellbeing/health');
  await expect(main(page).getByText(/LifeLink does not remind you/)).toBeVisible();
  await main(page).getByRole('button', { name: 'Add a medicine' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByText('Type a name.')).toBeVisible();
  await dialog.getByLabel('Name on the label').fill('Example tablets');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await main(page).getByRole('button', { name: 'Add an appointment' }).click();
  await dialog.getByLabel('With whom').fill('Example clinic');
  await dialog.getByLabel('Day').fill('2099-01-04');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(main(page).getByText('Example clinic')).toBeVisible();

  await main(page).getByRole('link', { name: 'Summary to show someone' }).click();
  const paper = page.getByRole('article', { name: 'Preview of the summary' });
  await expect(paper).toContainText('Example tablets');
  await expect(paper).toContainText('Example clinic');
  await expect(paper).toContainText('1 of 28 days');
  await expect(paper).not.toContainText('Only for me');
  await main(page).getByRole('checkbox', { name: 'Your notes, word for word' }).check();
  await expect(paper).toContainText('Only for me');
  const download = page.waitForEvent('download');
  await main(page).getByRole('button', { name: 'Save as text file' }).click();
  expect(await readFile(await (await download).path(), 'utf8')).toContain('Example tablets');
  // On paper: only the summary.
  await page.emulateMedia({ media: 'print' });
  await expect(paper).toBeVisible();
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(main(page).getByText('What to include')).toBeHidden();
});

for (const motion of ['reduce', 'no-preference'] as const)
  test(`breathing starts, changes, and stops at any time (motion: ${motion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await firstRun(page);
    await page.goto('./#/wellbeing/breathing');
    await expect(main(page).getByText(/Stop if you feel dizzy/)).toBeVisible();
    await main(page).getByRole('button', { name: 'Start' }).click();
    await expect(main(page).getByRole('status').getByText('Breathe in')).toBeVisible();
    await expect(page.locator('.wellbeing-breath__ring')).toHaveCount(motion === 'reduce' ? 0 : 1);
    await expect(main(page).getByRole('status').getByText('Breathe out')).toBeVisible();
    await main(page).getByRole('button', { name: 'Stop' }).click();
    await expect(main(page).getByRole('button', { name: 'Start' })).toBeVisible();
  });

test('one tap says how you are, before there is a passcode and while it is locked', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await firstRun(page);
  await page.goto('./#/wellbeing');
  await expect(main(page).getByText('The first time, you choose a passcode to keep it.')).toBeVisible();
  await pick(page, 'Good');
  await expect(main(page).getByText('You chose “Good”. It is not kept yet.')).toBeVisible();
  await main(page).getByRole('button', { name: 'Set a passcode' }).click();
  await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByLabel('Type it again').fill(PASSCODE);
  await main(page).getByLabel('I understand that nobody can recover it').check();
  await main(page).getByRole('button', { name: 'Set passcode and keep my answer' }).click();
  await expect(main(page).getByRole('button', { name: 'Clear How are you?' })).toBeVisible();
  await expect(main(page).getByRole('radio', { name: 'Good', exact: true })).toBeChecked();
  await main(page).getByRole('button', { name: 'Write more about today' }).click();
  await main(page).getByLabel('Note').fill('Rain on the roof');
  await page.waitForTimeout(800);

  // Locked: a new answer is kept with the unlock, and what was there stays.
  await page.reload();
  await pick(page, 'Low');
  await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByRole('button', { name: 'Unlock' }).click();
  await expect(main(page).getByLabel('Note')).toHaveValue('Rain on the roof');
  await expect(main(page).getByRole('radio', { name: 'Low', exact: true })).toBeChecked();
});

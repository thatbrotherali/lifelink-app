import { readFile } from 'node:fs/promises';
import { expect, firstRun, test } from './helpers';

test('Civic Credits go the whole way round, seen from every side', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await firstRun(page);
  await page.getByRole('link', { name: 'Market', exact: true }).click();
  await page.getByRole('link', { name: 'Try Civic Credits' }).click();
  await page.getByRole('button', { name: 'Start the trial' }).click();
  const main = page.getByRole('main');
  const hero = main.getByRole('region', { name: /credits|Credits/ }).first();
  await expect(hero).toContainText('0 credits');
  await expect(main.getByRole('button', { name: 'Use credits for A fresh loaf' })).toBeDisabled();

  await main.getByRole('button', { name: 'I can do this: Plant the winter beds' }).click();
  await main.getByRole('button', { name: 'I have finished' }).click();
  // Saying so is not enough: the program has to confirm it.
  await expect(hero).toContainText('0 credits');
  await main.getByRole('button', { name: 'Now be River Garden and confirm it' }).click();
  await main.getByRole('button', { name: 'Confirm it was done' }).click();
  await main.getByRole('radio', { name: 'Member' }).check();
  await expect(hero).toContainText('20 credits');

  await main.getByRole('button', { name: 'Use credits for A fresh loaf' }).click();
  await expect(hero).toContainText('15 credits');
  await main.getByRole('button', { name: 'Give 5 credits to Warm Meals' }).click();
  await expect(hero).toContainText('10 credits');
  await page.reload();
  await expect(hero).toContainText('10 credits');

  await main.getByRole('radio', { name: 'Business' }).check();
  await expect(hero).toContainText('5 credits');
  await main.getByLabel('What you will provide').fill('Day-old rolls');
  await main.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(main.getByText('Day-old rolls')).toBeVisible();
  await main.getByRole('button', { name: 'Hand back' }).click();
  await expect(hero).toContainText('0 credits');

  await main.getByRole('link', { name: 'See where credits go' }).click();
  await expect(main.getByText('It adds up: 20 created, 15 held and 5 handed back.')).toBeVisible();
  await expect(main).not.toContainText('Amina');
});

test('an organisation can write down its interest, and nothing is sent', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/market/join');
  await page.getByRole('button', { name: 'Save as a file' }).click();
  await expect(page.getByText('Enter a name')).toBeVisible();
  await expect(page.getByText('Choose at least one')).toBeVisible();
  await page.getByLabel('Name of your organisation').fill('Mill Street Bakery');
  await page.getByLabel('Sponsor a program').check();
  await expect(page.getByText('No money is taken here')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save as a file' }).click();
  const text = await readFile(await (await download).path(), 'utf8');
  expect(text).toContain('Mill Street Bakery');
  expect(text).toContain('not an agreement');
});

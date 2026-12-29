import type { Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
test.use({ viewport: { width: 390, height: 844 } });

test('anyone can read the plan without a name, and see what is not built and what is needed', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'What LifeLink is part of' }).click();
  await expect(main(page).getByRole('heading', { level: 1, name: 'The plan to end poverty' })).toBeVisible();
  await expect(main(page).getByText('No center exists yet', { exact: false })).toBeVisible();
  await main(page).getByRole('link', { name: 'What is built, and what is not' }).click();
  await expect(main(page).getByText('Offices that answer inside LifeLink', { exact: false })).toBeVisible();
  // Nothing here leads to a place that needs a name.
  for (const a of await main(page).getByRole('link', { name: /^See it/ }).all()) expect(await a.getAttribute('href')).toMatch(/#\/(services|plan|credits|skills|safety)/);
  await main(page).getByRole('link', { name: 'What is needed, and from whom' }).click();
  await expect(main(page).getByRole('link', { name: 'Write an email' })).toHaveAttribute('href', /^mailto:/);
  await page.goto('./#/plan/part/centers');
  await expect(main(page).getByText('never depend on working', { exact: false })).toBeVisible();
  await page.goto('./#/plan/read');
  await main(page).getByText('Papers about LifeLink').click();
  await expect(main(page).getByRole('link', { name: /The LifeLink Tablet/ })).toHaveAttribute('href', /^https:\/\/peopleoftheworld\.net\//);
});

test('the page for the United States: no name needed, and choosing a state shows help there', async ({ page }) => {
  await page.goto('./#/services/in/us');
  await expect(main(page).getByRole('heading', { level: 1, name: 'LifeLink: United States' })).toBeVisible();
  await expect(main(page).getByRole('heading', { name: 'SNAP (food stamps)' })).toBeVisible();
  await expect(main(page).getByRole('heading', { name: 'What is still missing here' })).toBeVisible();
  await main(page).getByLabel('State, province or nation').selectOption('US-TX');
  await main(page).getByRole('button', { name: 'Show me help here' }).click();
  await expect(main(page).getByText('Texas, United States')).toBeVisible();
  await main(page).getByRole('link', { name: /Where to start|Someone to ask|start/i }).first().click();
  await expect(main(page).getByRole('heading', { name: 'Texas government' })).toBeVisible();
});

test('someone in the United States sees what fits, with the last day', async ({ page }) => {
  await firstRun(page, { name: 'Maya', passcode: PASSCODE });
  await page.goto('./#/services/in/us');
  await main(page).getByLabel('State, province or nation').selectOption('US-OH');
  await main(page).getByRole('button', { name: 'Show what fits me' }).click();
  await main(page).getByRole('link', { name: 'Say how things are' }).click();
  const press = (name: string) => main(page).getByRole('button', { name, exact: true }).click();
  await press('I am a refugee, and my protection has been granted');
  await press('Yes, for now');
  await press('I can stay where I am');
  await press('Not enough, or not every day');
  await press('It does not reach to the end');
  await press('I need care that I am not getting');
  await press('I have what I need');
  await press('It is fine as it is');
  await press('22 to 66');
  await expect(main(page).getByText('concession card', { exact: false })).toHaveCount(0);
  await press('Go on');
  await press('See where I stand');
  await expect(main(page).getByRole('heading', { name: 'Food today' })).toBeVisible();
  await page.goto('./#/record/due');
  await expect(main(page).getByText('The rules changed in 2025 and 2026', { exact: false })).toBeVisible();
  await expect(main(page).getByRole('link', { name: /Your green card/ })).toBeVisible();
  await expect(main(page).getByText('SNAP (food stamps)')).toHaveCount(0);
});

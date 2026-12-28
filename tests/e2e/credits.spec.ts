import { expect, test } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('anyone can earn, spend and end a practice credit, and it is there after a restart', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('./#/plan/part/credits');
  await main.getByRole('link', { name: 'Try it in an invented town' }).click();
  await expect(main.getByText('Demo').first()).toBeVisible();
  await expect(main.getByText('wages cannot be paid in credits', { exact: false })).toBeVisible();
  await main.getByRole('link', { name: 'Do a practice shift' }).click();
  await main.getByLabel('Job').selectOption('tree-planter');
  await main.getByRole('button', { name: 'Book this shift' }).click();
  // Leaving in the middle loses nothing.
  await page.reload();
  await main.getByRole('button', { name: 'I have done the work' }).click();
  await main.getByRole('button', { name: 'Yes, this was done' }).click();
  await main.getByRole('button', { name: 'Yes, I agree' }).click();
  await main.getByRole('button', { name: 'Turn both keys' }).click();
  await expect(main.getByRole('heading', { name: '166.40 practice credits arrived' })).toBeFocused();
  await main.getByRole('link', { name: 'Use your credits' }).click();
  await main.getByRole('button', { name: 'Buy Weekly basket for one' }).click();
  await expect(main.getByText('You have 81.40')).toBeVisible();
  await main.getByRole('button', { name: 'Buy Weekly basket for one' }).click();
  await expect(main.getByRole('alert')).toContainText('There are not enough credits');
  await main.getByRole('radio', { name: 'For a bill' }).check({ force: true });
  await main.getByRole('button', { name: 'Pay Dog registration, desexed, a year' }).click();
  await expect(main.getByText('You have 36.40')).toBeVisible();
  await page.reload();
  await expect(main.getByText('You have 36.40')).toBeVisible();
  await main.getByRole('link', { name: 'See where the credits are now' }).click();
  await expect(main.getByText('The books agree', { exact: false })).toBeVisible();
  await main.getByRole('button', { name: 'Book as many as possible' }).click();
  await expect(main.getByText('The next was refused before starting', { exact: false })).toBeVisible();
});

test('every way to cheat gets an answer from the rules', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('./#/credits/cheat');
  for (let left = 11; left > 0; left--) {
    await main.getByRole('button', { name: /^Try it/ }).first().click();
    await expect(main.getByRole('button', { name: /^Try it/ })).toHaveCount(left - 1);
  }
  await expect(main.getByText('It got through')).toHaveCount(0);
  await expect(main.getByText('could not be tried here')).toHaveCount(0);
  await expect(main.getByText('no longer fits the fingerprint', { exact: false })).toBeVisible();
});

test('a paper says who wrote it and that nobody has checked it', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('./#/credits/papers');
  await main.getByLabel('Search the papers').fill('common resources');
  await main.getByRole('link', { name: /two sources of value join/ }).click();
  await expect(main.getByText('No real expert has checked it', { exact: false })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'A paragraph for the plan' })).toBeVisible();
});

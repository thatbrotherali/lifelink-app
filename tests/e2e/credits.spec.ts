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

test('many shifts in a row never get stuck, and pay over the limit goes to the bank', async ({ page }) => {
  test.setTimeout(90_000);
  const main = page.getByRole('main');
  await page.goto('./#/credits/shift');
  for (let n = 1; n <= 14; n++) {
    await main.getByRole('radio', { name: '8 hours' }).check({ force: true });
    await main.getByRole('button', { name: 'Book this shift' }).click();
    // The reserve is small on purpose. When it is used up, more money has to be put behind the work.
    const more = main.getByRole('link', { name: 'Put more money behind it' });
    await expect(more.or(main.getByRole('button', { name: 'I have done the work' }))).toBeVisible();
    if (await more.isVisible()) {
      await more.click();
      await main.getByRole('button', { name: 'Add 1,000 of income' }).click();
      await main.getByRole('link', { name: 'Civic Credits, in practice' }).click();
      await main.getByRole('link', { name: 'Do another shift' }).click();
      n--;
      continue;
    }
    for (const name of ['I have done the work', 'Yes, this was done', 'Yes, I agree', 'Turn both keys']) await main.getByRole('button', { name }).click();
    await expect(main.getByRole('heading', { name: /practice credits arrived/ })).toBeVisible();
    if (n === 3) await expect(main.getByText('went to your bank as cash', { exact: false })).toBeVisible();
    await main.getByRole('button', { name: 'Do another shift' }).click();
  }
  await page.goto('./#/credits/town');
  await expect(main.getByText('The books agree', { exact: false })).toBeVisible();
});

test('when new credits are stopped, finished work is paid in dollars', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('./#/credits/shift');
  for (const name of ['Book this shift', 'I have done the work', 'Yes, this was done', 'Yes, I agree']) await main.getByRole('button', { name }).click();
  await page.goto('./#/credits/town');
  await main.getByRole('button', { name: 'Stop new credits' }).click();
  await page.goto('./#/credits/shift');
  await main.getByRole('button', { name: 'Turn both keys' }).click();
  await expect(main.getByRole('alert')).toContainText('stopped');
  await main.getByRole('button', { name: 'Pay it in dollars' }).click();
  await expect(main.getByRole('heading', { name: '205.80 paid in dollars' })).toBeVisible();
});

test('the common pool starts full, keeps staff pay apart, and pays in credits', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('./#/credits');
  await main.getByRole('link', { name: /^The common pool/ }).click();
  await expect(main.locator('.credits-big')).toHaveText('166,237,657.00');
  await main.getByRole('button', { name: 'Leave it' }).click();
  await expect(main.getByText('37.63 stayed in the pool', { exact: false })).toBeVisible();
  await main.getByRole('button', { name: 'Pay hospital and school staff' }).click();
  await expect(main.getByText('What is free to use did not change', { exact: false })).toBeVisible();
  await main.getByRole('button', { name: 'Work 4 hours as a cook' }).click();
  await main.getByRole('button', { name: "Buy a week's food" }).click();
  await main.getByRole('button', { name: "The shop pays you for an hour's work" }).click();
  await main.getByRole('button', { name: 'The shop pays its power bill' }).click();
  await expect(main.getByText('47.50 went from the shop back into the pool')).toBeVisible();
  await expect(main.getByText('The last two always add up to the first', { exact: false })).toBeVisible();
  await page.reload();
  await expect(main.locator('.credits-three')).toContainText('117.10');
  await main.getByRole('button', { name: 'Swap mine' }).click();
  await expect(main.getByText('You have 117.10 in dollars now', { exact: false })).toBeVisible();
  await main.getByRole('button', { name: 'Swap mine' }).click();
  await expect(main.getByText('There are no credits to swap', { exact: false })).toBeVisible();
  await main.getByRole('button', { name: 'Choose pay in credits' }).click();
  await expect(main.getByText('Only you can see this mark.')).toBeVisible();
  await main.getByRole('switch', { name: "Put my name on the founders' roll" }).click();
  await expect(main.getByText('You can take it off at any time', { exact: false })).toBeVisible();
  await main.getByRole('radio', { name: 'Australia' }).check({ force: true });
  await expect(main.getByText('28,788.0 million')).toBeVisible();
  await main.getByRole('radio', { name: '10 years' }).check({ force: true });
  await expect(main.getByText('41.4 million')).toBeVisible();
});

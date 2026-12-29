import { expect, test } from './helpers';

import tests from '../../docs/civic-credits/data/skill-tests.json' with { type: 'json' };
import type { Page } from '@playwright/test';

/** Learns, passes the test and says "I am fit": what everyone needs before the first shift. */
async function getReady(page: Page, id: keyof typeof tests) {
  const main = page.getByRole('main');
  await page.goto(`./#/skills/${id}/test`);
  await main.getByRole('button', { name: 'Start the questions' }).click();
  for (const q of tests[id].questions) {
    await expect(main.getByRole('heading', { name: q.q, exact: true })).toBeVisible();
    await main.getByRole('radio', { name: q.options.find((o) => o.right)!.text, exact: true }).check();
    await main.getByRole('button', { name: /^(Next|See how it went)$/ }).click();
  }
  await expect(main.getByRole('heading', { name: /^You passed/ })).toBeFocused();
  await page.goto('./#/skills/fit');
  const fit = main.getByRole('button', { name: 'I am fit for work', exact: true });
  await expect(fit.or(main.getByText('You are ready for this week'))).toBeVisible();
  if (await fit.isVisible()) await fit.click();
  await expect(main.getByText('You are ready for this week')).toBeVisible();
}

test.use({ viewport: { width: 390, height: 844 } });

test('anyone can earn, spend and end a practice credit, and it is there after a restart', async ({ page }) => {
  const main = page.getByRole('main');
  await getReady(page, 'tools');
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
  await getReady(page, 'tools');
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
    if (n === 4) await expect(main.getByText('went to your bank as cash', { exact: false })).toBeVisible();
    await main.getByRole('button', { name: 'Do another shift' }).click();
  }
  await page.goto('./#/credits/town');
  await expect(main.getByText('The books agree', { exact: false })).toBeVisible();
});

test('when new credits are stopped, finished work is paid in dollars', async ({ page }) => {
  const main = page.getByRole('main');
  await getReady(page, 'tools');
  await page.goto('./#/credits/shift');
  for (const name of ['Book this shift', 'I have done the work', 'Yes, this was done', 'Yes, I agree']) await main.getByRole('button', { name }).click();
  await page.goto('./#/credits/town');
  await main.getByRole('button', { name: 'Stop new credits' }).click();
  await page.goto('./#/credits/shift');
  await main.getByRole('button', { name: 'Turn both keys' }).click();
  await expect(main.getByRole('alert')).toContainText('stopped');
  await main.getByRole('button', { name: 'Pay it in dollars' }).click();
  await expect(main.getByRole('heading', { name: '166.40 paid in dollars' })).toBeVisible();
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

test('no certificate, no work: learn it, pass it, and the job opens', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('./#/credits/jobs');
  await expect(main.getByText('2 jobs')).toBeVisible();
  await main.getByRole('radio', { name: 'All jobs' }).check({ force: true });
  await main.getByRole('link', { name: /^Community kitchen hand/ }).click();
  await expect(main.getByRole('link', { name: 'Try a shift' })).toHaveCount(0);
  await main.getByRole('link', { name: 'Food safety' }).click();
  await main.getByRole('link', { name: 'Learn and take the test' }).click();
  // Wrong answers close nothing and are not kept.
  await main.getByRole('button', { name: 'Start the questions' }).click();
  await main.getByRole('button', { name: 'Next' }).click();
  await expect(main.getByRole('alert')).toHaveText('Choose an answer first.');
  for (const q of tests.food.questions) {
    await expect(main.getByRole('heading', { name: q.q, exact: true })).toBeVisible();
    await main.getByRole('radio', { name: q.options.find((o) => !o.right)!.text, exact: true }).check();
    await main.getByRole('button', { name: /^(Next|See how it went)$/ }).click();
  }
  await expect(main.getByRole('heading', { name: 'Not yet' })).toBeVisible();
  await page.goto('./#/skills');
  await expect(main.getByText('Nothing yet', { exact: false })).toBeVisible();
  await getReady(page, 'food');
  await main.getByRole('link', { name: 'See what work is open to you' }).click();
  await expect(main.getByRole('link', { name: /^Community kitchen hand/ })).toBeVisible();
  await expect(main.getByRole('link', { name: /^Tree planting/ })).toHaveCount(0);
  // Someone who needs rest is told so kindly, and can answer again.
  await page.goto('./#/skills/fit');
  await main.getByRole('button', { name: 'Answer again' }).click();
  await main.getByRole('checkbox', { name: 'Fever, or something I could pass on' }).check();
  await expect(main.getByText('Rest first.', { exact: false })).toBeVisible();
  await main.getByRole('button', { name: 'I need to rest' }).click();
  await page.goto('./#/credits/shift');
  await expect(main.getByRole('heading', { name: 'You said that you need to rest' })).toBeVisible();
});

test('a licence from someone else opens work only after the issuer said yes', async ({ page }) => {
  const main = page.getByRole('main');
  await page.goto('./#/skills/police-check');
  await main.getByRole('button', { name: 'I have this' }).click();
  await expect(main.getByText('Not checked with the issuer yet')).toBeVisible();
  await main.getByRole('button', { name: 'Ask the issuer' }).click();
  await expect(main.getByText('nobody was really asked', { exact: false })).toBeVisible();
  await main.getByRole('button', { name: 'Take it off my list' }).click();
  await expect(main.getByRole('button', { name: 'I have this' })).toBeVisible();
});

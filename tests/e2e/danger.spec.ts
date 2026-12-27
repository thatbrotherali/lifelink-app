/** What must never go wrong: danger to life, and someone who may be watched. */
import type { Page } from '@playwright/test';
import { expect, firstRun, test } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });
const main = (page: Page) => page.getByRole('main');
const ask = async (page: Page, words: string) => {
  await page.goto('./#/find');
  await main(page).getByRole('searchbox').fill(words);
};

test('danger to life: the number at once while typing, and nothing else to read', async ({ page }) => {
  await firstRun(page);
  for (const said of ['my baby isnt breathing', "my mate od'd and wont wake up"]) {
    await ask(page, said);
    await expect(main(page).getByRole('link', { name: 'Call 000' })).toBeInViewport();
    await expect(main(page).locator('.ll-list-row')).toHaveCount(1);
    await expect(main(page).getByText(/died|News/)).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(main(page).locator('.ask-turn').first().getByRole('link', { name: 'Call 000' })).toBeVisible();
    await page.goto('./#/');
  }
  await ask(page, 'i want to end it');
  await expect(main(page).getByText('Please talk to someone now')).toBeVisible();
  const line = main(page).getByRole('link', { name: /^Call 13 11 14/ });
  await expect(line).toBeInViewport();
  await expect(line).toHaveClass(/primary/);
});

test('violence: the way out is always there, nothing is kept, and the question is gone afterwards', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/services');
  await main(page).getByRole('link', { name: 'Feeling unsafe' }).click();
  await expect(main(page).getByRole('button', { name: 'Leave this page' })).toBeVisible();
  await main(page).getByRole('link', { name: /safe place/ }).click();
  await expect(main(page).getByRole('button', { name: 'Leave this page' })).toBeVisible();
  await expect(main(page).getByRole('button', { name: /^Keep/ })).toHaveCount(0);
  await page.goto('./#/services/topic/safety');
  await expect(main(page).getByRole('link', { name: /^Call 1800/ }).first()).toBeVisible();
  await expect(main(page).getByRole('button', { name: /^Keep/ })).toHaveCount(0);
  await expect(page).toHaveTitle('LifeLink');

  await ask(page, 'he hits me');
  await page.keyboard.press('Enter');
  await expect(main(page).locator('.ask-turn__question')).toContainText('he hits me');
  await expect(main(page).getByRole('button', { name: 'Leave this page' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click();
  await expect(main(page).getByRole('link', { name: /My record/ })).toBeVisible();
  await page.goto('./#/find');
  await expect(main(page).getByRole('searchbox')).toBeVisible();
  await expect(page.getByText('he hits me')).toHaveCount(0);

  await ask(page, 'he hits me');
  await main(page).getByRole('button', { name: 'Leave this page' }).click();
  await expect(main(page).getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
});

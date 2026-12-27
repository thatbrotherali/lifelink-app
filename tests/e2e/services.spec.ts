import { expect, test, type Page } from '@playwright/test';
import { firstRun } from './helpers';

const main = (page: Page) => page.getByRole('main');
test.use({ timezoneId: 'Australia/Brisbane', viewport: { width: 390, height: 844 } });

test('government: guesses the place, shows services to call and keep, and the law', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/messages');
  await page.getByRole('navigation', { name: 'Parts of People' }).getByRole('link', { name: 'Government' }).click();
  await expect(main(page).getByText('Queensland, Australia')).toBeVisible();
  await expect(main(page).getByText('A guess from your device’s clock')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Emergency: call 000' })).toHaveAttribute('href', 'tel:000');
  await main(page).getByRole('button', { name: 'Use 000 for SOS' }).click();
  await expect(main(page).getByRole('button', { name: 'Use 000 for SOS' })).toHaveCount(0);
  await main(page).getByRole('link', { name: 'Money and debt' }).click();
  await expect(main(page).getByRole('link', { name: /^Call / }).first()).toHaveAttribute('href', /^tel:/);
  await main(page).getByRole('button', { name: /^Keep/ }).first().click();
  await expect(main(page).getByRole('button', { name: /^Kept/ })).toHaveCount(1);
  await main(page).getByRole('button', { name: /^Website/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('./#/services');
  await expect(main(page).getByRole('heading', { name: 'Services you keep' })).toBeVisible();
  await main(page).getByRole('link', { name: /Laws and parliament/ }).click();
  await expect(main(page).getByText('Queensland Legislation')).toBeVisible();
  await expect(main(page).getByText('Federal Register of Legislation')).toBeVisible();
  await page.goto('./#/safety');
  await expect(main(page).getByRole('link', { name: 'Call 000' })).toBeVisible();
});

test('works without a connection', async ({ page, context }) => {
  await firstRun(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.goto('./#/services/topic/housing');
  await expect(main(page).getByRole('link', { name: 'Call 1800 474 753 Homeless Hotline Queensland' })).toBeVisible();
  await page.goto('./#/ask');
  await page.getByLabel('What do you need?').fill('I can’t pay my rent');
  await page.keyboard.press('Enter');
  await expect(main(page).getByText('These fit best:')).toBeVisible();
});

test.describe('with a position', () => {
  test.use({ geolocation: { latitude: -33.8688, longitude: 151.2093 }, permissions: ['geolocation'] });
  test('finds the state on the device, and asks before the map is asked', async ({ page }) => {
    const asked: string[] = [];
    await page.route(/overpass-api\.de/, (route) => {
      asked.push(decodeURIComponent(route.request().postData()!.replace(/\+/g, ' ')));
      return route.fulfill({ json: { elements: [{ type: 'node', id: 5, lat: -33.87, lon: 151.21, tags: { amenity: 'library', name: 'City Library', phone: '+61 2 9242 8555' } }] }, headers: { 'access-control-allow-origin': '*' } });
    });
    await firstRun(page);
    await page.goto('./#/services/place');
    await main(page).getByRole('button', { name: 'Use my location' }).click();
    await expect(main(page).getByText('You seem to be in New South Wales, Australia.')).toBeVisible();
    await main(page).getByRole('button', { name: 'Save' }).click();
    await expect(main(page).getByText('New South Wales, Australia')).toBeVisible();
    await main(page).getByRole('link', { name: /Near you/ }).click();
    await main(page).getByRole('button', { name: 'Look around me' }).click();
    expect(asked).toEqual([]);
    await page.getByRole('dialog').getByRole('button', { name: 'Look around me' }).click();
    await expect(main(page).getByRole('heading', { name: 'City Library' })).toBeVisible();
    expect(asked[0]).toContain('-33.87,151.21');
    expect(asked[0]).not.toContain('151.2093');
    await expect(main(page).getByText('© OpenStreetMap contributors')).toBeVisible();
  });
});

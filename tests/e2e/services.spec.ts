import { expect, test, type Page } from '@playwright/test';
import { firstRun, PASSCODE } from './helpers';

const main = (page: Page) => page.getByRole('main');
test.use({ timezoneId: 'Australia/Brisbane', viewport: { width: 390, height: 844 } });

test('government: guesses the place, shows services to call and keep, and the law', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/messages');
  await page.getByRole('navigation', { name: 'Parts of People' }).getByRole('link', { name: 'Government' }).click();
  await expect(main(page).getByText('Queensland, Australia')).toBeVisible();
  await expect(main(page).getByText('(a guess)')).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'Emergency: call 000' })).toHaveAttribute('href', 'tel:000');
  await expect(page.getByRole('heading', { level: 1, name: 'Get help' })).toBeVisible();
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
  await page.goto('./#/find');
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

test('from Home to a real number in two taps', async ({ page }) => {
  await firstRun(page);
  await main(page).getByRole('link', { name: 'Get help' }).click();
  await main(page).getByRole('link', { name: 'A place to live' }).click();
  await expect(main(page).getByRole('link', { name: /^Call / }).first()).toBeInViewport({ ratio: 1 });
  await page.goto('./#/');
  await main(page).getByRole('link', { name: /Has something happened/ }).click();
  await main(page).getByRole('link', { name: 'I lost my home' }).click();
  await expect(main(page).getByRole('link', { name: /^Call .*Homeless Hotline/ })).toBeInViewport({ ratio: 1 });
});

test('a list of steps: ticks in memory, kept with a passcode, and Home says nothing about it', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/services/events/home');
  const tick = main(page).getByRole('checkbox', { name: 'Done Find a meal' });
  await tick.check();
  await expect(main(page).getByText('Your ticks are forgotten when you close LifeLink.')).toBeVisible();
  await main(page).getByRole('link', { name: 'Find a meal' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Food' })).toBeVisible();
  await page.goBack();
  await expect(tick).toBeChecked();
  await page.reload();
  await expect(tick).not.toBeChecked();

  await tick.check();
  await main(page).getByRole('button', { name: 'Keep this list' }).click();
  await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByLabel('Type it again').fill(PASSCODE);
  await main(page).getByLabel('I understand that nobody can recover it').check();
  await main(page).getByRole('button', { name: 'Set a passcode' }).click();
  await expect(main(page).getByText('This list is kept, encrypted on this device.')).toBeVisible();

  await page.goto('./#/');
  const next = main(page).getByRole('link', { name: 'Your list' });
  await expect(next).toHaveAttribute('href', '#/services/events');
  await expect(main(page).getByText(/lost my home/i)).toHaveCount(0);
  // Locked after a new start: only that there is a list.
  await page.reload();
  await main(page).getByRole('link', { name: 'Your list' }).click();
  await expect(main(page).getByRole('heading', { name: 'Your list' })).toBeVisible();
  await expect(main(page).getByRole('link', { name: 'I lost my home' })).toHaveCount(1);
  await main(page).getByRole('button', { name: 'Unlock to see it' }).click();
  await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByRole('button', { name: 'Unlock', exact: true }).click();
  await main(page).getByRole('link', { name: 'I lost my home' }).last().click();
  await expect(tick).toBeChecked();
  await main(page).getByRole('button', { name: 'Do not keep it' }).click();
  await page.goto('./#/');
  await expect(main(page).getByRole('link', { name: 'Your list' })).toHaveCount(0);
});

test('I feel unsafe: nothing is kept, and leaving goes away at once, also from what was asked', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/find');
  await page.getByLabel('What do you need?').fill('my husband hits me');
  await page.keyboard.press('Enter');
  await main(page).getByRole('link', { name: /^I feel unsafe/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'I feel unsafe' })).toBeVisible();
  await expect(page).toHaveTitle('LifeLink');
  await expect(main(page).getByRole('checkbox')).toHaveCount(0);
  await expect(main(page).getByRole('button', { name: /Keep|Listen/ })).toHaveCount(0);
  await expect(main(page).getByText('This does not clear your browser history.')).toBeVisible();
  // In reach from the end of the page too.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const leave = main(page).getByRole('button', { name: 'Leave this page' });
  await expect(leave).toBeInViewport({ ratio: 1 });
  await leave.click();
  await expect(page).toHaveURL(/#\/news$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/find$/);
  await expect(main(page).getByText('my husband hits me')).toHaveCount(0);
  await page.goto('./#/');
  await expect(main(page).getByText(/unsafe|Your list/i)).toHaveCount(0);
});

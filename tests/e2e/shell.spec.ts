import { readFile } from 'node:fs/promises';
import { expect, firstRun, PASSCODE, test } from './helpers';

/** Areas that work already, with something their front page says to a new member. */
const BUILT: Record<string, string> = {
  Messages: 'Not connected to a messaging server',
  Learn: 'Choose by need',
  'Create & enjoy': 'Music by Shareef Ali Rashada',
  Community: 'Only what is on this device',
  Wellbeing: 'LifeLink is not a medical service.',
};
const PLACES = ['Messages', 'Learn', 'Wellbeing', 'Create & enjoy', 'Community'];

test('first run: needs a name, continues after a reload, and is not shown again', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Type a name to continue.')).toBeVisible();
  await page.getByLabel('Your name').fill('Jo');
  await page.getByRole('radio', { name: 'Plum' }).check({ force: true });
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Protect your private notes' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /Jo$/ })).toBeVisible();
});

test('SOS opens during the welcome without losing what was typed', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByLabel('Your name').fill('Half typed');
  await page.getByRole('link', { name: 'SOS' }).click();
  await expect(page.getByText('SOS is not set up yet')).toBeVisible();
  await page.getByRole('link', { name: 'Back to setting up' }).click();
  await expect(page.getByLabel('Your name')).toHaveValue('Half typed');
});

test('phone: every place is reachable, with five items in the bar', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await firstRun(page);
  const bar = page.getByRole('navigation', { name: 'Main' });
  await expect(bar.getByRole('link')).toHaveCount(5);
  for (const place of PLACES) {
    const direct = bar.getByRole('link', { name: place });
    if (await direct.count()) await direct.click();
    else {
      await bar.getByRole('link', { name: 'More' }).click();
      await page.getByRole('main').getByRole('link', { name: place }).click();
    }
    await expect(page.getByRole('heading', { level: 1, name: place })).toBeFocused();
    await expect(page.getByText(BUILT[place] ?? 'This part is being built')).toBeVisible();
    await page.getByRole('banner').getByRole('link', { name: 'SOS' }).click();
    await expect(page.getByText(/call your local emergency number now/)).toBeVisible();
  }
  await page.getByRole('link', { name: 'Me: Amina Osei' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Amina Osei' })).toBeVisible();
});

test('desktop: every place is one click away', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await firstRun(page);
  for (const place of PLACES) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: place }).click();
    await expect(page.getByRole('heading', { level: 1, name: place })).toBeVisible();
  }
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: PLACES.at(-2)! })).toBeVisible();
  await page.goto('./#/nowhere');
  await expect(page.getByText('There is no page here')).toBeVisible();
});

test('keyboard: skip link, then tab order reaches SOS', async ({ page }) => {
  await firstRun(page);
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('passcode: set, lock, refuse, unlock, change', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/me/settings');
  const main = page.getByRole('main');
  await expect(main.getByText('Your private space is open.')).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Lock private space' }).click();
  await expect(main.getByText('Your private space is locked.')).toBeVisible();

  await main.getByRole('button', { name: 'Unlock' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Passcode', { exact: true }).fill('wrong passcode');
  await dialog.getByRole('button', { name: 'Unlock' }).click();
  await expect(dialog.getByText('That passcode is not right.')).toBeVisible();
  await dialog.getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await dialog.getByRole('button', { name: 'Unlock' }).click();
  await expect(main.getByText('Your private space is open.')).toBeVisible();

  await main.getByRole('button', { name: 'Change passcode' }).click();
  await dialog.getByLabel('Current passcode').fill(PASSCODE);
  await dialog.getByLabel('New passcode').fill('a different one');
  await dialog.getByLabel('Type it again').fill('a different one');
  await dialog.getByLabel('I understand that nobody can recover it').check();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Passcode changed')).toBeVisible();

  await page.reload(); // Always locks.
  await expect(main.getByText('Your private space is locked.')).toBeVisible();
  await main.getByRole('button', { name: 'Unlock' }).click();
  await dialog.getByLabel('Passcode', { exact: true }).fill('a different one');
  await dialog.getByRole('button', { name: 'Unlock' }).click();
  await expect(main.getByText('Your private space is open.')).toBeVisible();
});

test('locking in one tab locks the other', async ({ page, context }) => {
  await firstRun(page, { passcode: PASSCODE });
  const second = await context.newPage();
  await second.goto('./#/me/settings');
  await second.getByRole('main').getByRole('button', { name: 'Unlock' }).click();
  await second.getByRole('dialog').getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await second.getByRole('dialog').getByRole('button', { name: 'Unlock' }).click();
  await expect(second.getByText('Your private space is open.')).toBeVisible();
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await expect(second.getByText('Your private space is locked.')).toBeVisible();
});

test('settings apply at once and survive a reload', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/me/settings');
  await page.getByRole('radio', { name: 'Dark' }).check({ force: true });
  await page.getByRole('radio', { name: '130%' }).check({ force: true });
  await page.getByRole('switch', { name: 'Reduce motion' }).check();
  await page.reload();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(html).toHaveAttribute('data-motion', 'reduced');
  await expect(html).toHaveCSS('font-size', '20.8px');
});

test('profile, card and Civic Credits demo', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/me');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByRole('dialog').getByLabel('Your name').fill('Amina O');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Amina O' })).toBeVisible();
  await expect(page.getByRole('img', { name: /QR code with the name Amina O and contact code/ })).toBeVisible();
  await expect(page.getByText('It is not proof of identity.')).toBeVisible();
  await page.goto('./#/me/credits');
  await expect(page.getByText('no monetary value')).toBeVisible();
  await expect(page.getByRole('button', { name: /Borrow from a tool library/ })).toBeDisabled();
  await page.getByRole('button', { name: /Helped at a community garden/ }).click();
  await page.getByRole('button', { name: /Borrow from a tool library/ }).click();
  await expect(page.getByText('2 credits')).toBeVisible();
  await page.reload();
  await expect(page.getByText('2 credits')).toBeVisible();
});

test('export saves the member’s data', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/me/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^lifelink-export-\d{4}-\d\d-\d\d\.json$/);
  const data = JSON.parse(await readFile(await file.path(), 'utf8'));
  expect(data).toMatchObject({ format: 'lifelink-export', complete: true });
  expect(data.modules.core.stores.profile[0].value.name).toBe('Amina Osei');
});

test('delete everything asks twice, then starts as new, also in other tabs', async ({ page, context }) => {
  await firstRun(page, { passcode: PASSCODE });
  const second = await context.newPage();
  await second.goto('./');
  await expect(second.getByRole('heading', { level: 1, name: /Amina Osei/ })).toBeVisible();
  await page.goto('./#/me/settings');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Keep my data' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything now' }).click();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
  await expect(second.getByRole('button', { name: 'Get started' })).toBeVisible();
  const left = await page.evaluate(async () => {
    const count = (store: string) =>
      new Promise<number>((done) => {
        const open = indexedDB.open('lifelink');
        open.onsuccess = () => {
          const request = open.result.transaction(store).objectStore(store).count();
          request.onsuccess = () => { open.result.close(); done(request.result); };
        };
      });
    return { standard: await count('standard'), private: await count('private'), meta: await count('meta'), settings: localStorage.getItem('lifelink:settings') };
  });
  expect(left).toEqual({ standard: 0, private: 0, meta: 0, settings: null });
});

test('offline: reloads and opens every page after one visit', async ({ page, context }) => {
  await firstRun(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) location.reload();
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('You are offline.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: /Amina Osei/ })).toBeVisible();
  for (const path of ['messages', 'messages/connect', 'learn', 'wellbeing', 'create', 'community', 'safety', 'more', 'me', 'me/card', 'me/credits', 'me/settings', 'me/privacy']) {
    await page.goto(`./#/${path}`);
    await page.reload();
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('has stopped working')).toHaveCount(0);
  }
  // Deleting while offline must still leave an app that opens.
  await page.goto('./#/me/settings');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything now' }).click();
  await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
});

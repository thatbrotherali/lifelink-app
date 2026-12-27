/** Opening the private space with the device's own unlock. The browser's test authenticator really computes the PRF. */
import type { Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
async function authenticator(page: Page, hasPrf: boolean) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasUserVerification: true, isUserVerified: true, hasResidentKey: true, automaticPresenceSimulation: true, hasPrf },
  });
  return {
    verified: (isUserVerified: boolean) => cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified }),
    clear: () => cdp.send('WebAuthn.clearCredentials', { authenticatorId }),
    count: async () => (await cdp.send('WebAuthn.getCredentials', { authenticatorId })).credentials.length,
  };
}
async function turnOn(page: Page, passcode = PASSCODE) {
  await main(page).getByRole('button', { name: 'Turn on' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Passcode', { exact: true }).fill(passcode);
  await dialog.getByRole('button', { name: 'Turn on' }).click();
  return dialog;
}

test('the device opens the private space, the passcode still does, and it can be turned off', async ({ page }) => {
  test.slow();
  const device = await authenticator(page, true);
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/record/cv/add');
  await main(page).getByLabel('What did you do?').fill('Cook');
  await main(page).getByRole('button', { name: 'Save' }).click();
  await page.goto('./#/me/settings');
  // Only someone with the passcode can turn it on, and a wrong one makes no key on the device.
  const dialog = await turnOn(page, 'not the passcode');
  await expect(dialog.getByText('That passcode is not right.')).toBeVisible();
  expect(await device.count()).toBe(0);
  await dialog.getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await dialog.getByRole('button', { name: 'Turn on' }).click();
  await expect(main(page).getByRole('button', { name: 'Turn off' })).toBeVisible();

  await page.reload(); // Always locks.
  await page.goto('./#/record/cv');
  await expect(main(page).getByText('Cook')).toHaveCount(0);
  await main(page).getByRole('button', { name: 'Unlock with this device' }).click();
  await expect(main(page).getByRole('article').getByText('Cook')).toBeVisible();

  // The device does not recognise the person: nothing opens, and the passcode is there.
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await device.verified(false);
  await main(page).getByRole('button', { name: 'Unlock with this device' }).click();
  await expect(main(page).getByText('Nothing was opened.')).toBeVisible();
  await expect(main(page).getByText('Cook')).toHaveCount(0);
  await main(page).getByRole('button', { name: 'Use my passcode' }).click();
  await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main(page).getByRole('button', { name: 'Unlock' }).click();
  await expect(main(page).getByRole('article').getByText('Cook')).toBeVisible();

  // The device has forgotten its key.
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await device.verified(true);
  await device.clear();
  await main(page).getByRole('button', { name: 'Unlock with this device' }).click();
  await expect(main(page).getByText('Nothing was opened.')).toBeVisible();
  await page.goto('./#/me/settings');
  await main(page).getByRole('button', { name: 'Turn off' }).click();
  await expect(main(page).getByRole('button', { name: 'Turn on' })).toBeVisible();
  await page.goto('./#/record/cv');
  await expect(main(page).getByLabel('Passcode', { exact: true })).toBeVisible();
});

test('a device that cannot make the key says so and leaves nothing on', async ({ page }) => {
  await authenticator(page, false);
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/me/settings');
  const dialog = await turnOn(page);
  await expect(dialog.getByText('it cannot make the key that LifeLink needs')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(main(page).getByRole('button', { name: 'Turn on' })).toBeVisible();
});

test('without any such device, the passcode is the only way and nothing is offered', async ({ page }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/me/settings');
  await expect(main(page).getByText('This browser or device cannot do it')).toBeVisible();
  await expect(main(page).getByRole('button', { name: 'Turn on' })).toHaveCount(0);
});

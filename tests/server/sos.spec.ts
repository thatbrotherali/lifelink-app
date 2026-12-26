/** SOS through LifeLink Messages, between two members on a real server. */
import { expect, introduce, log, PASSCODE, test } from './helpers';

test('an SOS arrives in the conversation, then "I am safe"; offline it waits and says so', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  const { page } = amina;
  const main = page.getByRole('main');
  await amina.context.grantPermissions(['geolocation']);
  await amina.context.setGeolocation({ latitude: 1.23456, longitude: -2.5, accuracy: 18 });
  await page.goto('./#/safety/setup');
  await main.getByRole('button', { name: 'Save', exact: true }).click();
  await main.getByRole('button', { name: 'Add a person' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Ben');
  await dialog.getByLabel('In LifeLink Messages').selectOption(ben.id);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(main.getByText(ben.id)).toBeVisible();

  // Locked: nothing can go this way until the passcode opens Messages. Then it goes by itself.
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await page.getByRole('banner').getByRole('link', { name: 'SOS' }).click();
  await main.getByRole('button', { name: /ask anyway/ }).click();
  await expect(main.getByText(/Messages is locked/)).toBeVisible();
  await main.getByRole('button', { name: 'Unlock Messages' }).click();
  await main.getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await main.getByRole('button', { name: 'Unlock', exact: true }).click();
  await expect(main.getByText(/The messaging server received it at/)).toBeVisible();
  const arrived = log(ben.page).getByText(/^Not confirmed: sent from Amina Osei's phone/);
  await expect(arrived).toHaveCount(1);
  await expect(arrived).toContainText('1.23456, -2.50000');
  await expect(arrived).toContainText(`LifeLink member: ${amina.id}`);

  await main.getByRole('button', { name: 'I am safe now' }).click(); // Confirmed by the passcode a moment ago.
  await expect(log(ben.page).getByText(/^I am safe now\. This is Amina Osei/)).toHaveCount(1);
  await expect(main.getByText(/The messaging server received it at/)).toBeVisible();

  // Offline while the page is open: not sent, and said so. It goes when the connection returns.
  await page.getByRole('banner').getByRole('link', { name: 'SOS' }).click();
  await amina.context.setOffline(true);
  await main.getByRole('button', { name: /^Ask for help/ }).click();
  await expect(main.getByText(/No connection\. The message goes by itself/)).toBeVisible();
  await expect(main.getByText('Not sent', { exact: true })).toBeVisible();
  await amina.context.setOffline(false);
  await expect(log(ben.page).getByText(/^SOS from Amina Osei\. I need help/)).toHaveCount(1, { timeout: 60_000 });
});

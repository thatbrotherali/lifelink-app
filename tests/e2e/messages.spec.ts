/** Messages without any server, as every visitor finds it today. With a server: tests/server. */
import { expect, firstRun, PASSCODE, test } from './helpers';

test('says plainly that there is no server, and contacts nobody before being told to', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await firstRun(page);
  await page.goto('./#/messages');
  await expect(page.getByText('Messages and calls are built, but LifeLink does not have a public messaging server yet.')).toBeVisible();
  // Nothing that pretends to be a conversation: the two tabs, the way to connect, and an example that says it is one.
  await expect(page.getByRole('main').getByRole('link')).toHaveText(['Chats', 'Community', 'Government', 'Connect to a server', /^See an example.*Demo$/]);
  await page.getByRole('link', { name: 'Connect to a server' }).click();
  await expect(page.getByText('Messages keeps its keys in your private space')).toBeVisible();
  await page.goto('./#/messages/account');
  await expect(page.getByText('Not connected to a messaging server')).toBeVisible();
  await page.goto('./#/');
  await page.waitForTimeout(2500); // Front pages are fetched in the background after a moment.
  expect(requests.filter((r) => /messaging-|\.wasm|_matrix/.test(r))).toEqual([]);
});

test('checks a server address before asking for anything else', async ({ page, context }) => {
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/messages/connect');
  const go = async (address: string) => {
    await page.getByLabel('Server address').fill(address);
    await page.getByRole('button', { name: 'Continue' }).click();
  };
  await go('');
  await expect(page.getByText('Type the address of the server.')).toBeVisible();
  await go('http://chat.example.org');
  await expect(page.getByText('LifeLink only uses servers with a secure (https) address.')).toBeVisible();
  // This app's own address answers, but is no messaging server.
  await context.route('**/_matrix/client/versions', (r) => r.fulfill({ json: { hello: 'world' } }));
  await go(new URL(page.url()).host);
  await expect(page.getByText('it is not a messaging server')).toBeVisible();
  await context.route('**/_matrix/client/versions', (r) => r.fulfill({ json: { versions: ['v1.11'] } }));
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: /^Server: localhost/ })).toBeFocused();
  await expect(page.getByText('Not what you write, say, show or send.')).toBeVisible();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('That invitation is not valid.')).toBeVisible();
});

test('the messaging software is not part of installing the app', async ({ page }) => {
  await firstRun(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  const kept = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat());
  expect(kept.length).toBeGreaterThan(20);
  expect(kept.filter((u) => /messaging-|\.wasm/.test(u))).toEqual([]);
});

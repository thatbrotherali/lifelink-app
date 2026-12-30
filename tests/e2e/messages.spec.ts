/** Messages without any server, as every visitor finds it today. With a server: tests/server. */
import { expect, firstRun, PASSCODE, test } from './helpers';

test('says plainly that there is no server, and contacts nobody before being told to', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await firstRun(page);
  await page.goto('./#/messages');
  await expect(page.getByText('LifeLink does not have a public messaging server yet.')).toBeVisible();
  // Nothing that pretends to be a conversation: the tabs, an empty ring, and the way to connect.
  await expect(page.getByRole('main').getByRole('link')).toHaveText(['Chats', 'Moments', 'Community', 'Get help', 'Add someone', 'Connect to a server']);
  await page.getByRole('link', { name: 'Connect to a server' }).click();
  await expect(page.getByText('Messages keeps its keys in your private space')).toBeVisible();
  await page.goto('./#/messages/account');
  await expect(page.getByText('Chats and calls inside LifeLink')).toBeVisible();
  await page.goto('./#/');
  await page.waitForTimeout(2500); // Front pages are fetched in the background after a moment.
  expect(requests.filter((r) => /messaging-|\.wasm|_matrix/.test(r))).toEqual([]);
});

test('a person is added, called and texted without any server, and found by name', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await firstRun(page);
  const main = page.getByRole('main');
  await main.getByRole('link', { name: 'Contact someone' }).click();
  await main.getByRole('link', { name: 'Add someone' }).click();
  await main.getByRole('button', { name: 'Save' }).click();
  await expect(main.getByText('Type their name.')).toBeVisible();
  await main.getByLabel('Name').fill('Mary Osei');
  await main.getByRole('button', { name: 'Save' }).click();
  await expect(main.getByText('Type a phone number, or an email address below.')).toBeVisible();
  await main.getByLabel('Phone number').fill('0400 000 001');
  await main.getByRole('button', { name: 'Save' }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'Mary Osei' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:0400000001');
  await expect(main.getByRole('link', { name: 'Text' })).toHaveAttribute('href', 'sms:0400000001');
  await expect(main.getByRole('link', { name: 'Email' })).toHaveCount(0);
  await page.reload();
  await page.goto('./#/messages');
  await main.getByRole('link', { name: 'Mary' }).click();
  await main.getByRole('button', { name: 'Remove' }).click();
  await expect(main.getByRole('link', { name: 'Mary' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Put back' }).click();
  await expect(main.getByRole('link', { name: 'Mary' })).toBeVisible();
  await page.goto('./#/find');
  await main.getByRole('searchbox').fill('mary');
  await expect(main.getByRole('link', { name: 'Mary Osei' })).toBeVisible();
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

test('the ring: made-up people only when asked for, marked, and they lead to a call', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await firstRun(page);
  const main = page.getByRole('main');
  await page.goto('./#/messages');
  await expect(main.getByRole('link', { name: 'Add someone' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Ben' })).toHaveCount(0);
  await main.getByRole('button', { name: 'See an example' }).click();
  await expect(main.getByText('These people are made up.')).toBeVisible();
  await expect(main.getByText('Demo', { exact: true })).toBeVisible();
  await main.getByRole('link', { name: 'Ben' }).click();
  await expect(main.getByRole('heading', { level: 1, name: 'Ben Adeyemi' })).toBeFocused();
  await main.getByRole('link', { name: 'Video' }).click();
  await expect(main.getByText('Nobody is on the other end')).toBeVisible();
  await main.getByRole('link', { name: 'Hang up' }).click();
  await main.getByRole('link', { name: 'People', exact: true }).click();
  await expect(main.getByRole('link', { name: 'Ben' })).toBeVisible();
  await main.getByRole('button', { name: 'Hide the example' }).click();
  await expect(main.getByRole('link', { name: 'Ben' })).toHaveCount(0);
});

for (const motion of ['no-preference', 'reduce', 'reduced in Settings'] as const)
  test(`a face travels to the page about the person, and nothing else is held up (motion: ${motion})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: motion === 'reduce' ? 'reduce' : 'no-preference' });
    // Counts the transitions, and what moves in them while they run.
    await page.addInitScript(() => {
      const seen = { transitions: 0, moving: [] as string[], names: [] as string[] };
      Object.assign(window, { seen });
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = ((...a: Parameters<typeof start>) => {
        const t = start(...a);
        seen.transitions++;
        void t.ready.then(() => {
          for (const x of document.getAnimations()) {
            const e = (x.effect as KeyframeEffect).pseudoElement;
            if (e?.startsWith('::view-transition')) (Number(x.effect!.getComputedTiming().duration) > 1 ? seen.moving : seen.names).push(e);
          }
        }, () => undefined);
        return t;
      }) as typeof start;
    });
    await firstRun(page);
    if (motion === 'reduced in Settings') await page.evaluate(() => localStorage.setItem('lifelink:settings', JSON.stringify({ motion: 'reduced' })));
    await page.goto('./#/messages?example=1');
    await page.reload();
    await page.waitForTimeout(2500); // The page about a person is fetched in the background.
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Ben' }).click();
    await expect(main.getByRole('heading', { level: 1, name: 'Ben Adeyemi' })).toBeFocused();
    const seen = () => page.evaluate(() => (window as unknown as { seen: { transitions: number; moving: string[] } }).seen);
    await expect.poll(async () => (await seen()).transitions).toBeGreaterThan(0);
    const { moving } = await seen();
    if (motion === 'no-preference') {
      expect(moving.some((m) => m.includes('person-ben'))).toBe(true);
      expect(moving.filter((m) => !m.includes('person-ben'))).toEqual([]);
    } else expect(moving).toEqual([]);

    // The bars answer in the middle of it: slowed down, SOS is pressed while the face is still on its way.
    if (motion !== 'no-preference') return;
    await main.getByRole('link', { name: 'People', exact: true }).click();
    await page.addStyleTag({ content: '::view-transition-group(.travel) { animation-duration: 3s !important; }' });
    await main.getByRole('link', { name: 'Mum' }).click();
    await expect(main.getByRole('heading', { level: 1, name: 'Mum' })).toBeVisible();
    const sos = (await page.getByRole('banner').getByRole('link', { name: 'SOS' }).boundingBox())!;
    expect(await page.evaluate(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect).pseudoElement?.includes('person-mum')))).toBe(true);
    await page.mouse.click(sos.x + sos.width / 2, sos.y + sos.height / 2);
    await expect(page).toHaveURL(/#\/safety/);
  });

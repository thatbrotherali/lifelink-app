/** SOS on a phone: set-up, confirming, sending, failing safely. Phone numbers are from ranges kept for fiction. */
import type { CDPSession, Page } from '@playwright/test';
import { expect, firstRun, PASSCODE, test } from './helpers';

const HERE = { latitude: 1.23456, longitude: -2.5, accuracy: 18 };
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
test.use({ viewport: { width: 360, height: 740 } });

const main = (page: Page) => page.getByRole('main');
/** Notes the links that would open the phone's own apps, instead of following them. */
async function watchApps(page: Page) {
  await page.addInitScript(() => {
    const opened: string[] = [];
    Object.assign(window, { opened });
    document.addEventListener('click', (e) => {
      const a = e.composedPath().find((n) => n instanceof HTMLAnchorElement);
      if (a && /^(sms|tel):/.test(a.href)) { opened.push(a.href); e.preventDefault(); }
    });
  });
}
const opened = (page: Page) => page.evaluate(() => (window as unknown as { opened: string[] }).opened);
const lastText = async (page: Page) => decodeURIComponent((await opened(page)).filter((u) => u.startsWith('sms:')).at(-1)!.split('body=')[1]!);

async function authenticator(page: Page): Promise<{ cdp: CDPSession; id: string }> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId: id } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasUserVerification: true, isUserVerified: true, hasResidentKey: true, automaticPresenceSimulation: true },
  });
  return { cdp, id };
}
async function setUp(page: Page, { people = [['Ben Adeyemi', '+1 555 555 0101'], ['Chidi Eze', '+1 555 555 0102']], device = false } = {}) {
  await page.goto('./#/safety/setup');
  await main(page).getByLabel('Your phone number').fill('+1 555 555 0100');
  await main(page).getByLabel('Short facts for a helper').fill('Allergic to penicillin');
  await main(page).getByRole('button', { name: 'Save', exact: true }).click();
  for (const [name, phone] of people) {
    await main(page).getByRole('button', { name: 'Add a person' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name').fill(name!);
    await dialog.getByLabel('Phone number').fill(phone!);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toHaveCount(0);
  }
  await main(page).getByRole('button', { name: 'Change number' }).click();
  await main(page).getByLabel('Your local emergency number').fill('000 000');
  await main(page).getByRole('button', { name: 'Save number' }).click();
  await expect(main(page).getByRole('link', { name: 'Call 000000' })).toBeVisible();
  if (device) {
    await main(page).getByRole('button', { name: 'Use this device to confirm' }).click();
    await expect(main(page).getByText('This device can confirm that it is you.')).toBeVisible();
  }
}
const toSos = (page: Page) => page.getByRole('banner').getByRole('link', { name: 'SOS' }).click();
const ask = (page: Page) => main(page).getByRole('button', { name: /^Ask for help/ });
/** Locks the private space, which also ends any recent confirmation. */
const lock = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Lock private space' }).click();

test.describe('where no number is known', () => {
  test.use({ timezoneId: 'Etc/UTC' });
  test('before set-up, in the welcome and offline: the emergency number comes first', async ({ page, context }) => {
    await watchApps(page);
    await page.goto('./');
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    await page.getByRole('link', { name: 'SOS' }).click();
    const first = main(page).locator('a, button, input').first();
    await expect(first).toHaveText('Call 112');
    await expect(main(page).getByText('not everywhere')).toBeVisible();
    await main(page).getByLabel('Your local emergency number').fill('nobody');
    await main(page).getByRole('button', { name: 'Save number' }).click();
    await expect(main(page).getByText('Type the number as you would dial it.')).toBeVisible();
    await main(page).getByLabel('Your local emergency number').fill('000');
    await main(page).getByRole('button', { name: 'Save number' }).click();
    await main(page).getByRole('link', { name: 'Call 000' }).click();
    expect(await opened(page)).toEqual(['tel:000']);
    await expect(main(page).getByRole('link', { name: 'Set up SOS' })).toHaveCount(0);
    await page.reload();
    await expect(first).toHaveText('Call 000');
  });
});

test('the local number is there before any set-up, in the welcome and offline', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('link', { name: 'SOS' }).click();
  await expect(main(page).locator('a, button, input').first()).toHaveText('Call 000');
  await expect(main(page).getByText('where your device seems to be')).toBeVisible();
});

test.describe('with a fingerprint, on Android', () => {
  test.use({ userAgent: ANDROID, geolocation: HERE, permissions: ['geolocation'] });
  test('from anywhere: two taps and a fingerprint to the message, while locked', async ({ page }) => {
    await watchApps(page);
    const { cdp, id } = await authenticator(page);
    await firstRun(page, { passcode: PASSCODE });
    await setUp(page, { device: true });
    await lock(page);
    await page.goto('./#/learn');
    // Taps, counted.
    await toSos(page); // 1
    await ask(page).click(); // 2, then the fingerprint
    await expect(main(page).getByText(/Confirmed at .* with this device’s fingerprint, face or PIN/)).toBeVisible();
    await expect(main(page).getByText('Latitude 1.23456, longitude -2.50000.')).toBeVisible();
    await main(page).getByRole('link', { name: /Text all 2 people/ }).click(); // 3. The fourth is "send" in the messaging app.
    expect((await opened(page))[0]).toMatch(/^sms:\+15555550101,\+15555550102\?body=SOS%20from%20Amina%20Osei/);
    const text = await lastText(page);
    for (const s of ['My phone: +15555550100', '1.23456, -2.50000', 'within about 18 m', 'geo:1.23456,-2.50000', 'Allergic to penicillin', 'LifeLink confirmed Amina Osei', 'Ref ']) expect(text).toContain(s);
    expect(text).not.toMatch(/TEST|Not confirmed/);
    await expect(main(page).getByText(/It cannot see whether you pressed send/)).toBeVisible();

    // The link can go; the coordinates stay. One person at a time works too.
    await main(page).getByRole('switch', { name: 'Add a map link' }).uncheck();
    await main(page).getByRole('link', { name: 'Text Chidi Eze' }).click();
    expect((await opened(page)).at(-1)).toMatch(/^sms:\+15555550102\?body=/);
    expect(await lastText(page)).not.toContain('geo:');
    await main(page).getByRole('link', { name: 'Call Ben Adeyemi' }).click();
    expect((await opened(page)).at(-1)).toBe('tel:+15555550101');

    // Closed and opened again: still there.
    await page.reload();
    await expect(main(page).getByRole('link', { name: /Text all 2 people/ })).toBeVisible();
    await page.goto('./#/');
    await expect(main(page).getByRole('heading', { name: 'You asked for help' })).toBeVisible();
    await toSos(page);
    await main(page).getByRole('link', { name: 'Continue, or say you are safe' }).click();

    // "I am safe" has to be confirmed as well.
    await main(page).getByRole('button', { name: 'I am safe now' }).click();
    await expect(main(page).getByRole('heading', { level: 1, name: 'I am safe now' })).toBeVisible();
    await main(page).getByRole('link', { name: /Text all 2 people/ }).click();
    expect(await lastText(page)).toMatch(/^I am safe now\. This is Amina Osei, about my SOS [A-Z0-9]{4} of/);
    await page.goto('./#/');
    await expect(page.getByRole('heading', { name: 'You asked for help' })).toHaveCount(0);

    // A finger that is not known: help still goes, and says so.
    await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: false });
    await page.reload();
    await toSos(page);
    await ask(page).click();
    await expect(main(page).getByText('That did not work, or it was cancelled.')).toBeVisible();
    await main(page).getByRole('button', { name: 'Use LifeLink passcode' }).click();
    await main(page).getByLabel('LifeLink passcode', { exact: true }).fill('not the passcode');
    await main(page).getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(main(page).getByText(/That passcode is not right/)).toBeVisible();
    // This one opens the messaging app by itself, inside the tap.
    const handedOver = page.waitForRequest(/^sms:/);
    await main(page).getByRole('button', { name: 'Go on without confirming' }).click();
    const url = (await handedOver).url();
    expect(url).toMatch(/^sms:\+15555550101,\+15555550102\?body=/);
    expect(decodeURIComponent(url.split('body=')[1]!)).toMatch(/^Not confirmed: sent from Amina Osei's phone\./);
    await expect(main(page).getByText('Not confirmed. The message says so.')).toBeVisible();
    // After a page opens another app, this browser waits for an answer to a question nobody sees here, and ignores
    // every tap on that page (also on a page without LifeLink). So the second tap is made in a new window.
    const again = await page.context().newPage();
    await watchApps(again);
    await again.goto('./#/safety');
    await main(again).getByRole('link', { name: 'Continue, or say you are safe' }).click();
    await main(again).getByRole('link', { name: /Text all 2 people/ }).click();
    expect(await lastText(again)).toMatch(/^Not confirmed: sent from Amina Osei's phone\./);
  });
});

test.describe('on iPhone, without location or WebAuthn', () => {
  test.use({ userAgent: IPHONE });
  test('passcode while locked; no position; quiet mode; offline', async ({ page, context }) => {
    await watchApps(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'PublicKeyCredential', { value: undefined });
      navigator.geolocation.getCurrentPosition = (_ok, fail) => fail?.({ code: 1 } as GeolocationPositionError);
      navigator.geolocation.watchPosition = (_ok, fail) => { fail?.({ code: 1 } as GeolocationPositionError); return 1; };
    });
    await firstRun(page, { passcode: PASSCODE });
    await setUp(page);
    await expect(main(page).getByText('This browser offers no fingerprint, face or PIN check.')).toBeVisible();
    await main(page).getByRole('button', { name: 'Allow and test' }).click();
    await expect(main(page).getByText(/Location is blocked for LifeLink/)).toBeVisible();
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    await toSos(page);
    await main(page).getByRole('switch', { name: 'Quiet mode' }).check();
    await page.reload(); // Quiet mode stays.
    await expect(main(page).getByRole('switch', { name: 'Quiet mode' })).toBeChecked();
    await ask(page).click();
    await expect(main(page).getByLabel('LifeLink passcode', { exact: true })).toBeFocused();
    await main(page).getByLabel('LifeLink passcode', { exact: true }).fill(PASSCODE);
    await page.keyboard.press('Enter');
    await expect(main(page).getByText(/Confirmed at .* with the LifeLink passcode/)).toBeVisible();
    await expect(main(page).getByText('No position. The message says so.')).toBeVisible();
    await main(page).getByRole('link', { name: /Text all 2 people/ }).click();
    expect((await opened(page)).at(-1)).toMatch(/^sms:\/open\?addresses=\+15555550101,\+15555550102&body=/);
    const text = await lastText(page);
    expect(text).toContain('Where: not known');
    expect(text).toContain('DO NOT CALL ME');
    // Not on Home in quiet mode.
    await page.goto('./#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'You asked for help' })).toHaveCount(0);
  });
});

test.describe('anyone holding the phone', () => {
  test.use({ geolocation: HERE, permissions: ['geolocation'] });
  test('can ask without confirming, unless the member switched that off', async ({ page }) => {
    await watchApps(page);
    await firstRun(page, { passcode: PASSCODE });
    await setUp(page, { people: [['Ben Adeyemi', '+15555550101']] });
    await lock(page);
    await expect(main(page).getByText('Ben Adeyemi')).toHaveCount(0); // Set-up is closed.
    await toSos(page);
    await main(page).getByRole('button', { name: 'I cannot confirm who I am: ask anyway' }).click();
    await main(page).getByRole('link', { name: /^Text Ben Adeyemi Opens/ }).click();
    expect(await lastText(page)).toMatch(/^Not confirmed/);
    // Past alerts need the passcode.
    await page.goto('./#/safety/history');
    await expect(main(page).getByText(/Reference/)).toHaveCount(0);
    await main(page).getByLabel('Passcode', { exact: true }).fill(PASSCODE);
    await main(page).getByRole('button', { name: 'Unlock' }).click();
    await expect(main(page).getByText(/Reference .* Not confirmed\. The message says so\./)).toBeVisible();
    await expect(main(page).getByText('Messaging app opened for Ben Adeyemi.')).toBeVisible();
    await main(page).getByRole('button', { name: /^Remove [A-Z0-9]{4}$/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
    await expect(main(page).getByText('No alerts yet.')).toBeVisible();

    await page.goto('./#/safety/setup');
    await main(page).getByRole('switch', { name: 'Allow asking without confirming' }).uncheck();
    await lock(page);
    await toSos(page);
    await expect(main(page).getByRole('button', { name: /ask anyway/ })).toHaveCount(0);
    await ask(page).click();
    await expect(main(page).getByText(/Going on without confirming is switched off/)).toBeVisible();
    await expect(main(page).getByRole('link', { name: 'Call 000000' })).toBeVisible();
  });

  test('a passcode typed moments ago is enough, and practice is marked TEST', async ({ page }) => {
    await watchApps(page);
    await firstRun(page, { passcode: PASSCODE });
    await setUp(page);
    await main(page).getByRole('link', { name: 'Practise' }).click();
    await main(page).getByRole('button', { name: /^Practise asking for help/ }).click();
    await expect(main(page).getByRole('heading', { level: 1, name: 'Practice alert' })).toBeVisible();
    await main(page).getByRole('link', { name: /Text all 2 people/ }).click();
    const text = await lastText(page);
    expect(text).toMatch(/^TEST\. This is only practice/);
    expect(text).toMatch(/TEST: nothing has happened\.$/);
    await main(page).getByRole('button', { name: 'Finish practice' }).click();
    await expect(ask(page)).toBeVisible();
    await expect(main(page).getByText(/You asked for help at/)).toHaveCount(0);
  });

  test('removing the passcode ends confirmation but not SOS; deleting everything ends both', async ({ page }) => {
    await firstRun(page, { passcode: PASSCODE });
    await setUp(page);
    await page.evaluate(async () => {
      const open = await new Promise<IDBDatabase>((done) => { const r = indexedDB.open('lifelink'); r.onsuccess = () => done(r.result); });
      const tx = open.transaction(['meta', 'private'], 'readwrite');
      tx.objectStore('meta').clear();
      tx.objectStore('private').clear();
      await new Promise((done) => { tx.oncomplete = done; });
      open.close();
    });
    await page.reload();
    await toSos(page);
    await expect(main(page).getByText('Your passcode was removed')).toBeVisible();
    await ask(page).click();
    await expect(main(page).getByText(/nothing can confirm that it is you/)).toBeVisible();
    await main(page).getByRole('button', { name: 'Go on without confirming' }).click();
    await expect(main(page).getByText('Not confirmed. The message says so.')).toBeVisible();
    await page.goto('./#/me/settings');
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete everything now' }).click();
    await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
    await page.getByRole('link', { name: 'SOS' }).click();
    await expect(main(page).getByRole('link', { name: 'Call 000' })).toBeVisible();
  });
});

test.describe('confirmed a moment ago, on a phone', () => {
  test.use({ userAgent: ANDROID, geolocation: HERE, permissions: ['geolocation'] });
  test('the big button asks for the messaging app at once', async ({ page }) => {
    await firstRun(page, { passcode: PASSCODE });
    await setUp(page);
    await toSos(page); // 1
    await ask(page).click(); // 2, then "send" in the messaging app.
    await expect(main(page).getByText(/LifeLink asked your messaging app to open at/)).toBeVisible();
  });
});

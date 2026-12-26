/**
 * Every messaging screen with real conversations, at the three review sizes, light and dark: axe, sideways
 * scrolling, and large text. Set LIFELINK_SHOTS to a folder to keep a picture of each.
 */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { firstRun } from '../e2e/helpers';
import { png } from './files';
import { expect, introduce, log, PASSCODE, say, test, toServer, unlock } from './helpers';

const SIZES = { phone: [360, 740], tablet: [820, 1180], desktop: [1440, 900] } as const;
const shots = process.env.LIFELINK_SHOTS;

async function look(page: Page, name: string, ready: () => Promise<unknown>) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [size, [width, height]] of Object.entries(SIZES)) {
    await page.setViewportSize({ width, height });
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await ready();
      await page.waitForTimeout(150);
      const where = `${name}-${size}-${colorScheme}`;
      if (shots) await page.screenshot({ path: `${shots}/${where}.png` });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
      await fits(page, where);
    }
  }
}
async function fits(page: Page, where: string) {
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${where} scrolls sideways`).toBeLessThanOrEqual(0);
}
const heading = (page: Page, name: string | RegExp) => () => expect(page.getByRole('heading', { name }).first()).toBeVisible();

test('before there is an account', async ({ device }) => {
  const { page } = await device();
  await firstRun(page, { name: 'Amina Osei', passcode: PASSCODE });
  await page.goto('./#/messages');
  await look(page, '01-not-connected', heading(page, 'Not connected to a messaging server'));
  await page.goto('./#/messages/connect');
  await look(page, '02-server', heading(page, 'Connect to a server'));
  await toServer(page);
  await page.getByRole('button', { name: 'Create account' }).click();
  await look(page, '03-create-account', heading(page, /^Server:/));
});

test('with conversations', async ({ member }) => {
  test.setTimeout(420_000);
  const amina = await member('Amina Osei', { recovery: true });
  const { page } = amina;
  await look(page, '04-recovery-none', heading(page, 'Your messages have no safety net'));
  await page.getByRole('button', { name: 'Make a recovery key' }).click();
  await look(page, '05-recovery-key', heading(page, 'Your recovery key'));

  const ben = await member('Ben Adeyemi');
  const cleo = await member('Cleo Marsh');
  await introduce(amina, ben);
  await say(ben.page, 'Good morning! Are you still coming to the allotment on Saturday?');
  await expect(log(page).getByText('Good morning!')).toBeVisible();
  await say(page, 'Yes, I will bring the spare watering can and some of the seedlings from the kitchen window. They have grown a lot since you last saw them.');
  await page.getByTestId('file-picker').setInputFiles({ name: 'seedlings.png', mimeType: 'image/png', buffer: png(480, 320) });
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(log(ben.page).getByRole('img')).toBeVisible();
  await ben.page.getByTestId('file-picker').setInputFiles({ name: 'Planting plan for the shared beds, spring.txt', mimeType: 'text/plain', buffer: Buffer.from('x'.repeat(48_000)) });
  await say(ben.page, 'Here is the plan');
  await expect(log(page).getByText('Here is the plan')).toBeVisible();
  await page.getByRole('button', { name: /Options for the message from Ben.*/ }).last().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reply' }).click();
  await say(page, 'Perfect, thank you');
  await expect(log(ben.page).getByText('Perfect, thank you')).toBeVisible();
  await ben.page.getByRole('button', { name: 'Voice call' }).click();
  await expect(page.getByText('Voice call for you')).toBeVisible();
  await look(page, '10-call-ringing', () => expect(page.getByText('Voice call for you')).toBeVisible());
  await ben.page.getByRole('button', { name: 'Hang up' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await look(page, '06-chat', heading(page, 'Ben Adeyemi'));
  await page.getByRole('button', { name: /Options for the message from Amina/ }).last().click();
  await look(page, '07-message-options', heading(page, 'Message'));
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Details' }).click();
  await look(page, '08-details', heading(page, 'Is it really them?'));

  // An invitation waiting, a group, and something unread.
  await page.goto('./#/messages/new');
  await page.getByRole('radio', { name: 'A group' }).check({ force: true });
  await page.getByLabel('Group name').fill('Garden helpers');
  await page.getByLabel('What it is for').fill('Who waters when, and who has the key');
  await page.getByLabel('Member ID or contact code').fill(ben.id);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('main').getByText(ben.id)).toBeVisible();
  await look(page, '09-new-group', heading(page, 'New conversation'));
  await page.getByRole('button', { name: 'Create the group' }).click();
  await heading(page, 'Garden helpers')();
  await cleo.page.goto('./#/messages/new');
  await cleo.page.getByLabel('Member ID or contact code').fill(amina.id);
  await cleo.page.getByRole('button', { name: 'Find' }).click();
  await cleo.page.getByRole('button', { name: 'Invite Amina Osei' }).click();
  await page.goto('./#/messages');
  await say(ben.page, 'See you at ten then');
  await expect(page.getByText('Cleo Marsh wants to talk with you')).toBeVisible();
  await expect(page.getByRole('link', { name: /1 unread/ })).toBeVisible();
  await look(page, '11-list', heading(page, 'People'));
  await page.goto('./#/');
  await look(page, '12-home', () => expect(page.getByText('1 unread message')).toBeVisible());
  await page.goto('./#/messages/account');
  await look(page, '13-account', heading(page, 'Your devices'));
  await page.getByRole('button', { name: 'Sign out' }).click();
  await look(page, '14-sign-out', heading(page, 'Sign out of Messages?'));
  await page.keyboard.press('Escape');

  // Large text, and right to left.
  for (const [textSize, dir] of [[200, 'ltr'], [100, 'rtl']] as const) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.evaluate((size) => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: size })), textSize);
    await page.reload();
    await unlock(page);
    await page.goto('./#/messages');
    await expect(page.getByRole('link', { name: /^Ben Adeyemi/ })).toBeVisible();
    for (const path of ['messages', 'messages/account', 'messages/new', 'chat']) {
      if (path === 'chat') {
        await page.goto('./#/messages');
        await page.getByRole('link', { name: /^Ben Adeyemi/ }).click();
        await expect(log(page).getByText('See you at ten then')).toBeVisible();
      } else await page.goto(`./#/${path}`);
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
      await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
      await page.waitForTimeout(200);
      if (shots) await page.screenshot({ path: `${shots}/20-${path.replace('/', '-')}-phone-${textSize}-${dir}.png` });
      await fits(page, `${path} ${textSize}% ${dir}`);
    }
  }
});

test('during a video call', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await expect(amina.page.getByRole('button', { name: 'Video call', exact: true })).toBeVisible();
  await amina.page.getByRole('button', { name: 'Video call', exact: true }).click();
  await ben.page.getByRole('button', { name: 'Answer' }).click();
  const picture = ben.page.getByLabel('Picture of Amina Osei');
  await expect.poll(() => picture.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
  await look(ben.page, '15-video-call', () => expect(picture).toBeVisible());
  await ben.page.getByRole('button', { name: 'Make the call small' }).click();
  await look(ben.page, '16-call-small', () => expect(ben.page.getByRole('button', { name: 'Hang up' })).toBeVisible());
  await ben.page.getByRole('button', { name: 'Hang up' }).click();
});

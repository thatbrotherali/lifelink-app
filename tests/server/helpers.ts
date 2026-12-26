import { execFileSync } from 'node:child_process';
import { expect, test as base, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { firstRun, PASSCODE } from '../e2e/helpers';

export { expect, PASSCODE };
export const SERVER = 'localhost:8008';
export const DOMAIN = 'lifelink.localhost';
export const PASSWORD = 'made up for tests only';

const admin = (...args: string[]) => execFileSync(process.execPath, ['server/admin.mjs', ...args, '--dir', process.env.LIFELINK_SERVER_DIR!], { encoding: 'utf8' });
export const invitation = () => /Invitation: (\S+)/.exec(admin('invite'))![1]!;

export interface Member {
  page: Page;
  context: BrowserContext;
  id: string;
  name: string;
}
interface Fixtures {
  /** Opens a new device. Every device is watched for script errors and for requests to other hosts. */
  device: (options?: Parameters<Browser['newContext']>[0]) => Promise<{ page: Page; context: BrowserContext }>;
  /** A new device with a new member on it. */
  member: (name: string, options?: { recovery?: boolean }) => Promise<Member>;
}

export const test = base.extend<Fixtures>({
  device: async ({ browser, baseURL }, use) => {
    const contexts: BrowserContext[] = [];
    const problems: string[] = [];
    const hosts = [new URL(baseURL!).host, SERVER];
    await use(async (options) => {
      const context = await browser.newContext({ baseURL, viewport: { width: 1200, height: 860 }, ...options });
      contexts.push(context);
      context.on('request', (r) => {
        const url = new URL(r.url());
        if (/^(https?|wss?):$/.test(url.protocol) && !hosts.includes(url.host)) problems.push(`external request: ${r.url()}`);
      });
      context.on('weberror', (e) => problems.push(`page error: ${e.error().stack ?? e.error().message}`));
      context.on('console', (m) => {
        // The browser itself logs refused requests, which are part of signing in and of being offline.
        if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) problems.push(`console: ${m.text()}`);
      });
      return { context, page: await context.newPage() };
    });
    for (const c of contexts) await c.close();
    expect(problems).toEqual([]);
  },
  member: async ({ device }, use) => {
    await use(async (name, { recovery = false } = {}) => {
      const { page, context } = await device();
      await firstRun(page, { name, passcode: PASSCODE });
      const user = `${name.split(' ')[0]!.toLowerCase()}${Math.random().toString(36).slice(2, 7)}`;
      await signUp(page, user);
      if (!recovery) await page.getByRole('main').getByRole('link', { name: 'Later' }).click();
      return { page, context, name, id: `@${user}:${DOMAIN}` };
    });
  },
});

export async function toServer(page: Page) {
  await page.goto('./#/messages/connect');
  await page.getByLabel('Server address').fill(SERVER);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText(`Server: ${SERVER}`)).toBeVisible();
}
export async function signUp(page: Page, user: string, token = invitation()) {
  await toServer(page);
  await page.getByLabel('Invitation').fill(token);
  await page.getByLabel('Choose a member name').fill(user);
  await page.getByLabel('Account password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Type the password again').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Your messages have no safety net')).toBeVisible({ timeout: 40_000 });
}
export async function signIn(page: Page, user: string) {
  await toServer(page);
  await page.getByRole('radio', { name: 'I have an account' }).check({ force: true });
  await page.getByLabel('Member name').fill(user);
  await page.getByLabel('Account password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
export async function makeRecoveryKey(page: Page): Promise<string> {
  await page.getByRole('main').getByRole('button', { name: 'Make a recovery key' }).click();
  const key = await page.getByTestId('recovery-key').innerText();
  await page.getByLabel('I have put my recovery key somewhere safe').check();
  await page.getByRole('link', { name: 'Done' }).click();
  return key;
}
export async function unlock(page: Page) {
  await page.getByRole('main').getByLabel('Passcode', { exact: true }).fill(PASSCODE);
  await page.getByRole('main').getByRole('button', { name: 'Unlock' }).click();
}

/** `from` invites `to`, who accepts. Both end up in the conversation. */
export async function introduce(from: Member, to: Member) {
  await from.page.goto('./#/messages/new');
  await from.page.getByLabel('Member ID or contact code').fill(to.id);
  await from.page.getByRole('button', { name: 'Find' }).click();
  await from.page.getByRole('button', { name: `Invite ${to.name}` }).click();
  await expect(from.page.getByRole('heading', { level: 1, name: to.name })).toBeVisible();
  await to.page.goto('./#/messages');
  await expect(to.page.getByText(`${from.name} wants to talk with you`)).toBeVisible();
  await to.page.getByRole('button', { name: 'Accept' }).click();
  await expect(to.page.getByRole('heading', { level: 1, name: from.name })).toBeVisible();
}
export async function say(page: Page, text: string) {
  await page.getByRole('textbox', { name: /^(Message|Add some words)$/ }).fill(text);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
}
export const log = (page: Page) => page.getByRole('log');

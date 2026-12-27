import { expect, test as base, type Page } from '@playwright/test';

export const PASSCODE = 'correct horse battery';

/** Every test also fails on console errors and on any request to another host. */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context, baseURL }, use) => {
      const problems: string[] = [];
      const host = new URL(baseURL!).host;
      context.on('request', (r) => {
        const url = new URL(r.url());
        if (/^(https?|wss?):$/.test(url.protocol) && url.host !== host) problems.push(`external request: ${r.url()}`);
      });
      context.on('console', (m) => {
        if (m.type() === 'error') problems.push(`console: ${m.text()}`);
      });
      context.on('weberror', (e) => problems.push(`page error: ${e.error().message}`));
      await use();
      // Being offline makes the browser itself log failed update checks.
      expect(problems.filter((p) => !p.includes('ERR_INTERNET_DISCONNECTED'))).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** Goes through the welcome. Leave out the passcode to skip that step. */
export async function firstRun(page: Page, { name = 'Amina Osei', passcode }: { name?: string; passcode?: string } = {}) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Continue' }).click();
  if (passcode) {
    await page.getByRole('button', { name: 'Set a passcode' }).click();
    await page.getByLabel('Passcode', { exact: true }).fill(passcode);
    await page.getByLabel('Type it again').fill(passcode);
    await page.getByLabel('I understand that nobody can recover it').check();
    await page.getByRole('button', { name: 'Set passcode and finish' }).click();
  } else {
    await page.getByRole('button', { name: 'Skip for now' }).click();
  }
  // Home greets with the first name.
  await expect(page.getByRole('heading', { level: 1, name: name.split(' ')[0] })).toBeVisible();
}

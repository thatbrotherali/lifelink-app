import { expect, test, type Page } from '@playwright/test';
import { firstRun, PASSCODE } from './helpers';

const main = (page: Page) => page.getByRole('main');
test.use({ timezoneId: 'Australia/Brisbane', viewport: { width: 390, height: 844 } });

/** Stands in for OpenRouter: signs in, and answers with a script. The tests never reach the real one. */
async function openRouter(page: Page, script: (step: number, body: { messages: { role: string; content: string }[] }) => unknown) {
  const sent: { url: string; body: string; auth: string | undefined }[] = [];
  let step = 0;
  await page.route(/openrouter\.ai/, async (route) => {
    const r = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    sent.push({ url: r.url(), body: r.postData() ?? '', auth: r.headers()['authorization'] });
    const u = new URL(r.url());
    if (u.pathname === '/auth') {
      const back = new URL(u.searchParams.get('callback_url')!);
      back.search = new URLSearchParams({ code: 'one-time', state: u.searchParams.get('state')! }).toString();
      return route.fulfill({ status: 302, headers: { location: back.href } });
    }
    if (u.pathname.endsWith('/auth/keys')) return route.fulfill({ json: { key: 'member-key' }, headers: cors });
    return route.fulfill({ json: { choices: [{ message: script(step++, JSON.parse(r.postData()!) as never) }] }, headers: cors });
  });
  return sent;
}
const use = (name: string, args: unknown) => ({ content: null, tool_calls: [{ id: 'x', type: 'function', function: { name, arguments: JSON.stringify(args) } }] });

test('without an AI: a whole question from the search bar finds the right place, and nothing is sent', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.hostname !== 'localhost') outside.push(r.url()); });
  await firstRun(page);
  await page.getByRole('banner').getByRole('link', { name: 'Ask or find anything' }).click();
  await page.getByLabel('What are you looking for?').fill('I can’t pay my rent. Who can help me?');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Ask LifeLink' })).toBeVisible();
  await expect(main(page).getByText('These fit best:')).toBeVisible();
  await expect(main(page).getByRole('link', { name: /Housing|A place to live/ })).toBeVisible();
  await expect(main(page).getByText('No AI is connected.')).toBeVisible();
  expect(page.url()).not.toContain('rent');
  await page.getByLabel('What do you need?').fill('My husband is hitting me');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(main(page).getByRole('link', { name: /^Call / }).first()).toHaveAttribute('href', /^tel:/);
  await page.getByRole('button', { name: 'Forget this conversation' }).click();
  await expect(main(page).getByText('My husband')).toHaveCount(0);
  expect(outside).toEqual([]);
});

test('with an AI: sign in, use a tool, ask before sound, open a page, and lock', async ({ page }) => {
  const sent = await openRouter(page, (step, { messages }) => {
    if (step === 0) return use('official_services', { topic: 'housing' });
    if (step === 1) return { content: `**Here** is what I found. ${messages.at(-1)!.content.includes('Queensland') ? 'You are in Queensland.' : ''}` };
    if (step === 2) return use('play_radio', { station: 'Radio Swiss Jazz' });
    if (step === 3) return { content: 'All right, no radio.' };
    if (step === 4) return use('open_page', { address: '/learn/start' });
    return { content: 'I opened it for you.' };
  });
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/ask/connect');
  await page.getByRole('button', { name: 'Sign in with OpenRouter' }).click();
  await page.getByRole('link', { name: 'Go to OpenRouter' }).click();
  // Coming back is a new start, so the private space is locked and has to be opened to keep the key.
  await expect(page.getByRole('heading', { level: 1, name: 'Connect an AI' })).toBeVisible();
  expect(page.url()).not.toContain('one-time');
  await main(page).getByLabel('Passcode', { exact: true }).first().fill(PASSCODE);
  await main(page).getByRole('button', { name: 'Unlock' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ask LifeLink' })).toBeVisible();
  await expect(main(page).getByText('Your questions go to OpenRouter and a free AI')).toBeVisible();
  expect(JSON.parse(sent.find((s) => s.url.endsWith('/auth/keys'))!.body)).toMatchObject({ code: 'one-time', code_challenge_method: 'S256' });

  const box = page.getByLabel('What do you need?');
  await box.fill('I need somewhere to live');
  await box.press('Enter');
  await expect(main(page).getByText('Here is what I found. You are in Queensland.')).toBeVisible();
  await expect(main(page).getByText('Answered by an AI through OpenRouter. It can be wrong.')).toBeVisible();
  const chat = sent.filter((s) => s.url.endsWith('/chat/completions'));
  expect(chat[0]!.auth).toBe('Bearer member-key');
  // The member's name is not part of what the AI is told.
  expect(chat.map((c) => c.body).join()).not.toContain('Amina');

  await box.fill('Play some jazz');
  await box.press('Enter');
  await expect(main(page).getByText('It comes straight from SRG SSR')).toBeVisible();
  await main(page).getByRole('button', { name: 'No', exact: true }).click();
  await expect(main(page).getByText('All right, no radio.')).toBeVisible();

  await box.fill('Test my level');
  await box.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Find your starting point' })).toBeVisible();
  await expect(page.locator('.shell__dock').getByText('I opened it for you.')).toBeVisible();
  await page.locator('.shell__dock').getByRole('link', { name: /Back to your question/ }).click();
  await expect(main(page).getByText('I opened it for you.')).toBeVisible();

  // The key is unreadable while the private space is locked.
  await page.getByRole('button', { name: 'Lock private space' }).click();
  await expect(main(page).getByText('Unlock to use your AI')).toBeVisible();
  await page.goto('./#/ask/connect');
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await page.goto('./#/ask');
  await expect(main(page).getByText('No AI is connected.')).toBeVisible();
});

test('says what went wrong with the AI, and still helps', async ({ page }) => {
  await page.route(/localhost:11434/, (route) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    return route.request().url().endsWith('/models') ? route.fulfill({ json: { data: [{ id: 'gemma' }, { id: 'embed-x' }] }, headers: cors }) : route.fulfill({ status: 429, json: {}, headers: cors });
  });
  await firstRun(page);
  await page.goto('./#/ask/connect');
  await page.getByRole('button', { name: 'Find its models' }).click();
  await page.getByRole('button', { name: 'Use this AI' }).click();
  await page.getByLabel('What do you need?').fill('I want to learn maths');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(main(page).getByText('The AI is busy')).toBeVisible();
  await expect(main(page).locator('.ask-turn a').first()).toBeVisible();
});

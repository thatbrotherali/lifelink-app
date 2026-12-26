import AxeBuilder from '@axe-core/playwright';
import { test as plain, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expect, firstRun, test } from './helpers';

const main = (page: Page) => page.getByRole('main');
const stage = (page: Page) => page.locator('.learn-g-stage');
const open = async (page: Page, game: string) => {
  await page.goto(`./#/learn/games/${game}`);
  await expect(page.getByRole('button', { name: /^Start/ })).toBeVisible();
};
const choose = (page: Page, name: string) => page.locator('.ll-segments__option').filter({ hasText: new RegExp(`^${name}$`) }).click();
const axe = async (page: Page, where: string) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
};
const hide = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
/** Reads the sentence as a screen reader would, and says whether it is true. */
const truth = async (page: Page, not = '') => {
  const status = stage(page).getByRole('status').first();
  await expect(status).toHaveText(/ is /);
  if (not) await expect(status).not.toHaveText(not);
  const text = (await status.textContent())!;
  const [, picture, no, word] = /^(\w+) is (not )?(\w+)$/.exec(text)!;
  return { text, answer: no ? picture !== word : picture === word };
};

test('Decision, timed: keys, touch, result, best and past games', async ({ page }) => {
  await firstRun(page);
  await page.goto('./#/learn');
  await page.getByRole('link', { name: /^Decision, Memory and Focus/ }).click();
  await page.getByRole('link', { name: /^Decision/ }).click();
  await expect(page.getByRole('switch', { name: 'Sound effects' })).not.toBeChecked();
  await choose(page, 'Short');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(stage(page).getByText('Get ready')).toBeVisible();
  let last = '';
  for (let i = 0; i < 10; i++) {
    const { text, answer } = await truth(page, last);
    last = text;
    const said = i === 3 ? !answer : answer;
    if (i % 2) await page.keyboard.press(said ? 'ArrowRight' : 'ArrowLeft');
    else await stage(page).getByRole('button', { name: said ? 'True' : 'False' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Result: 9 of 10' })).toBeFocused();
  await expect(main(page).getByRole('status')).toHaveText('Saved on this device.');
  await expect(page.getByRole('img', { name: 'Wrong answers: number 4' })).toBeVisible();
  await axe(page, 'result');
  await page.getByRole('link', { name: 'Your results' }).click();
  await expect(page.getByText('Decision: Short')).toBeVisible();
  await axe(page, 'results');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save a copy' }).click();
  const saved = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(saved.runs).toHaveLength(1);
  expect(saved.runs[0]).toMatchObject({ game: 'decision', mode: 'short', way: 'timed', correct: 9, questions: 10 });
  expect(saved.runs[0].averageMs).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Delete all results' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete results' }).click();
  await expect(page.getByRole('heading', { name: 'No results yet' })).toBeVisible();
  // The way of playing was remembered.
  await open(page, 'decision');
  await expect(page.getByRole('radio', { name: 'Short' })).toBeChecked();
});

test('Decision, relaxed: keyboard only, by text, and the Daily counts once', async ({ page }) => {
  await firstRun(page);
  await open(page, 'decision');
  await choose(page, 'Relaxed');
  await page.getByRole('button', { name: /^Start puzzle/ }).focus();
  await page.keyboard.press('Enter');
  for (let i = 0; i < 10; i++) {
    const { answer } = await truth(page);
    await page.keyboard.press(answer ? 'ArrowRight' : 'ArrowLeft');
    await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
    if (i === 0) await axe(page, 'relaxed answer');
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'Result: 10 of 10' })).toBeFocused();
  await expect(page.getByText('Average', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Change game settings' }).click();
  await expect(page.getByText('You have done today’s puzzle: 10 of 10.')).toBeVisible();
  await page.goto('./#/learn/games');
  await expect(page.getByText('Today’s puzzle: 10 of 10')).toBeVisible();
});

test('a hidden game pauses, and the run is kept as interrupted but never as a best', async ({ page }) => {
  await firstRun(page);
  await open(page, 'decision');
  await choose(page, 'Short');
  await page.getByRole('button', { name: 'Start' }).click();
  const { text } = await truth(page);
  await hide(page, true);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await expect(stage(page).getByText(text)).toHaveCount(0);
  await axe(page, 'paused');
  await page.waitForTimeout(1500);
  await hide(page, false);
  await page.getByRole('button', { name: 'Carry on' }).click();
  let last = '';
  for (let i = 0; i < 10; i++) {
    const now = await truth(page, last);
    if (i === 0) expect(now.text).toBe(text);
    last = now.text;
    await page.keyboard.press(now.answer ? 'ArrowRight' : 'ArrowLeft');
  }
  await expect(page.getByText('Saved as interrupted.')).toBeVisible();
  await page.goto('./#/learn/games/results');
  await expect(page.getByText('Interrupted')).toBeVisible();
  await expect(page.locator('.learn-g-bests')).toHaveCount(0);
});

test('Endless Decision ends when time runs out, and says why', async ({ page }) => {
  await firstRun(page);
  await open(page, 'decision');
  await choose(page, 'Endless');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { name: 'Result: 0 right' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/“.+ is .+” is (true|false)\./)).toBeVisible();
  await expect(page.getByText('Not saved, because no answers were right this time.')).toBeVisible();
});

test('Memory, relaxed and offline: the whole Daily by text', async ({ page }) => {
  await firstRun(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) location.reload();
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.context().setOffline(true);
  await open(page, 'memory');
  await choose(page, 'Relaxed');
  await page.getByRole('button', { name: /^Start puzzle/ }).click();
  const names = (text: string) => text.split(/,? and |, /);
  for (let i = 0; i < 10; i++) {
    const status = stage(page).getByRole('status').first();
    await expect(status).toHaveText(/^Remember these/);
    const set = names((await status.textContent())!.replace(/^Remember these \d+ /, ''));
    expect(set).toHaveLength(3 + Math.floor(i / 2));
    await page.getByRole('button', { name: 'I am ready' }).click();
    await expect(status).toHaveText(/^Which one/);
    const asked = (await status.textContent())!;
    const options = names(/Choose from: (.+)\.$/.exec(asked)![1]!);
    const answer = options.find((x) => set.includes(x) === asked.includes('missing'))!;
    if (i === 8) await axe(page, 'memory question');
    await stage(page).getByRole('button', { name: answer, exact: true }).click();
    await expect(stage(page).getByText('Right.', { exact: true })).toBeVisible();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'Result: 10 of 10' })).toBeVisible();
  await page.context().setOffline(false);
});

test('Memory, timed: the set goes away by itself; three mistakes end Endless', async ({ page }) => {
  await firstRun(page);
  await open(page, 'memory');
  await choose(page, 'Endless');
  await page.getByRole('button', { name: 'Start' }).click();
  for (let i = 0; i < 3; i++) {
    const status = stage(page).getByRole('status').first();
    await expect(status).toHaveText(/^Remember these 3/);
    const set = (await status.textContent())!.replace(/^Remember these \d+ /, '').split(/,? and |, /);
    await expect(status).toHaveText(/^Which one/, { timeout: 8000 });
    const asked = (await status.textContent())!;
    const wrong = /Choose from: (.+)\.$/.exec(asked)![1]!.split(/,? and |, /).find((x) => set.includes(x) !== asked.includes('missing'))!;
    await stage(page).getByRole('button', { name: wrong, exact: true }).click();
    await expect(stage(page).getByText(/^Not right\. It was /)).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Result: Level 1' })).toBeVisible();
});

test('Focus, timed: a press in time, a press too soon, and holding back', async ({ page }) => {
  await firstRun(page);
  await open(page, 'focus');
  await choose(page, 'Practice');
  await page.getByRole('button', { name: 'Start' }).click();
  await page.keyboard.press('Space');
  await expect(stage(page).getByText('Too soon: wait for the sign.')).toBeVisible();
  const seen = new Set<string>();
  // Presses in the page itself, so that a busy test machine does not make every press late.
  await page.evaluate(() => {
    let was: Element | null = null;
    new MutationObserver(() => {
      const sign = document.querySelector('.learn-g-watch .learn-g-sign');
      if (sign && sign !== was && !sign.querySelector('circle')) setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })), 120);
      was = sign;
    }).observe(document.querySelector('.learn-g-watch')!, { childList: true });
  });
  await expect(async () => {
    seen.add((await stage(page).getByRole('status').textContent())!);
    expect([...seen]).toEqual(expect.arrayContaining(['Good.', 'Well held.']));
  }).toPass({ timeout: 35_000, intervals: [150] });
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText('Practice is not saved.')).toBeVisible();
});

test('Focus, relaxed: each sign is said and waits', async ({ page }) => {
  await firstRun(page);
  await open(page, 'focus');
  await expect(page.getByText('This way cannot be played with a screen reader')).toBeVisible();
  await choose(page, 'Relaxed');
  await choose(page, 'Endless');
  await page.getByRole('button', { name: 'Start' }).click();
  for (let i = 1; i <= 4; i++) {
    const status = stage(page).getByRole('status');
    await expect(status).toHaveText(new RegExp(`^Sign ${i}: plus`));
    const circled = (await status.textContent())!.includes('circle');
    const right = i === 1;
    await stage(page).getByRole('button', { name: circled === right ? 'Hold back' : 'Press' }).click();
    await expect(stage(page).locator('.learn-g-feedback')).toHaveAttribute('data-right', String(right));
  }
  await expect(page.getByRole('heading', { name: 'Result: 1 right' })).toBeVisible();
});

test('Focus, by sound: starts, listens, and counts a press before the sound as too soon', async ({ page }) => {
  await firstRun(page);
  await open(page, 'focus');
  await choose(page, 'By sound');
  await choose(page, 'Practice');
  await page.getByRole('button', { name: 'Press for this' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(stage(page).getByText('Listen')).toBeVisible();
  await stage(page).getByRole('button', { name: 'Press' }).click();
  await expect(stage(page).getByText('Too soon: wait for the sign.')).toBeVisible();
  // Left alone, the next sounds are either held or missed. Either way the game goes on without the screen.
  await expect(stage(page).getByText(/Too slow|Well held/)).toBeVisible({ timeout: 8000 });
  await axe(page, 'sound');
});

for (const [width, height, size] of [[360, 740, 100], [320, 640, 100], [360, 740, 200], [820, 1180, 200]] as const) {
  test(`games fit at ${width}px with text at ${size}%, and SOS stays in reach`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await firstRun(page);
    await page.evaluate((textSize) => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize })), size);
    await page.reload();
    for (const game of ['decision', 'memory', 'focus']) {
      await open(page, game);
      await choose(page, 'Relaxed');
      await page.getByRole('button', { name: /^Start/ }).click();
      await expect(stage(page)).toBeVisible();
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), game).toBeLessThanOrEqual(0);
      await expect.soft(page.getByRole('link', { name: 'SOS' }).first()).toBeInViewport();
      if (size === 100 && height === 740) await expect.soft(stage(page).getByRole('button').last()).toBeInViewport({ ratio: 1 });
    }
  });
}

test('on a small phone the timed games keep their answers on the screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await firstRun(page);
  for (const game of ['decision', 'focus']) {
    await open(page, game);
    await choose(page, 'Endless');
    await page.getByRole('button', { name: 'Start' }).click();
    const bar = (await page.getByRole('navigation').last().boundingBox())!;
    const answer = (await stage(page).getByRole('button').last().boundingBox())!;
    expect.soft(answer.y + answer.height, game).toBeLessThanOrEqual(bar.y);
  }
});

// Not the shared `test`: following the link on purpose contacts another host, which is answered here.
plain('the original games open only through the leave dialog', async ({ page, context }) => {
  const seen: string[] = [];
  await context.route(/^https:\/\//, async (route) => {
    seen.push(route.request().url());
    await route.fulfill({ contentType: 'text/html', body: '<title>Games</title>' });
  });
  await firstRun(page);
  await page.goto('./#/learn/games');
  await page.getByRole('button', { name: 'See the original games' }).click();
  const dialog = page.getByRole('dialog', { name: 'You are leaving LifeLink' });
  await expect(dialog.getByText('peopleoftheworld.net')).toBeVisible();
  expect(seen).toEqual([]);
  await dialog.getByRole('link', { name: 'Open in a new tab' }).click();
  await expect.poll(() => seen).toEqual(['https://peopleoftheworld.net/play.html']);
});

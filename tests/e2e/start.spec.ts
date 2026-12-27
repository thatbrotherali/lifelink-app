/** Find your starting point. Questions are looked up in the app's own files, so new ones need no change here. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { spoken } from '../../src/modules/learn/start/parts/spoken';
import { expect, firstRun, test } from './helpers';

interface Question { id: string; subject: string; band: number; skill: string; prompt: string; passage?: string; figure?: unknown; options: { text: string; right: boolean }[] }
const folder = new URL('../../src/modules/learn/start/questions/', import.meta.url);
const questions = readdirSync(folder).flatMap((f) => JSON.parse(readFileSync(new URL(f, folder), 'utf8')) as Question[]);
const UNKNOWN = 'I don’t know this yet';

const main = (page: Page) => page.getByRole('main');
const h1 = (page: Page, name: string | RegExp) => page.getByRole('heading', { level: 1, name });
const noSeriousProblems = async (page: Page, where: string) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), where).toEqual([]);
};
const fits = async (page: Page, where: string) =>
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${where} scrolls sideways`).toBeLessThanOrEqual(0);

/** The question on the screen. Two may share a prompt, so the answers must fit too. */
async function shown(page: Page): Promise<Question> {
  const group = main(page).getByRole('group').filter({ has: page.getByRole('radio') });
  const prompt = await group.locator('legend').evaluate((e) => e.textContent);
  const texts = await group.locator('label').allTextContents();
  const q = questions.find((x) => x.prompt === prompt && x.options.every((o) => texts.includes(o.text)));
  expect(q, `a question with the prompt “${prompt}”`).toBeDefined();
  // Some say what the answer is, so they are for writers only.
  if (![q!.prompt, q!.passage].some((x) => x?.includes(q!.skill))) await expect(main(page)).not.toContainText(q!.skill);
  return q!;
}
const pick = (page: Page, text: string) => main(page).getByRole('radio', { name: text, exact: true }).check();
const next = (page: Page) => main(page).getByRole('button', { name: /^(Next|Finish)$/ }).click();
const at = (page: Page, n: number) => expect(h1(page, `Question ${n} of at most 7`)).toBeFocused();

async function begin(page: Page) {
  await page.goto('./#/learn');
  await main(page).getByRole('link', { name: 'Take a look' }).click();
  await expect(h1(page, 'Find your starting point')).toBeVisible();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(h1(page, 'What would you like to do first?')).toBeFocused();
  await page.getByRole('button', { name: 'Get better with numbers' }).click();
  await expect(h1(page, 'Which lessons suit you?')).toBeFocused();
  await page.getByRole('button', { name: 'Lessons for adults' }).click();
}
/** Answers until the starting points are there. */
async function answerAll(page: Page, from: number, knows: (q: Question) => boolean, each?: (n: number) => Promise<void>) {
  let n = from;
  for (; n <= 7; n++) {
    await expect(h1(page, `Question ${n} of at most 7`).or(h1(page, 'Your starting points'))).toBeVisible();
    if (await h1(page, 'Your starting points').isVisible()) break;
    await at(page, n);
    await each?.(n);
    const q = await shown(page);
    await pick(page, knows(q) ? q.options.find((o) => o.right)!.text : UNKNOWN);
    await next(page);
  }
  await expect(h1(page, 'Your starting points')).toBeVisible();
}
/** Opens the parts that are closed at first: each subject, how it was answered, and the questions. */
const openAll = async (page: Page) => {
  await expect(main(page).locator('.learn-start-fold')).toHaveCount(2);
  await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('.learn-start-point > details, .learn-start-fold').forEach((d) => { d.open = true; }));
};
const point = (page: Page, name: string) => main(page).getByRole('region', { name, exact: true });

test('a whole session: stop, reload, go back, results, own choice, look back', async ({ page }) => {
  test.setTimeout(90_000);
  await firstRun(page);
  // One screen for each question about the member. A reload and Back both keep the place.
  await page.goto('./#/learn/start');
  await expect(h1(page, 'Find your starting point')).toBeVisible();
  expect((await main(page).innerText()).split(/\s+/).length).toBeLessThan(45);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Get better with numbers' }).click();
  await expect(h1(page, 'Which lessons suit you?')).toBeFocused();
  await noSeriousProblems(page, 'about the member');
  await page.reload();
  await expect(h1(page, 'Which lessons suit you?')).toBeVisible();
  await main(page).getByRole('button', { name: 'Back' }).click();
  await expect(h1(page, 'What would you like to do first?')).toBeFocused();
  await begin(page);

  await at(page, 1);
  const first = await shown(page);
  expect(first).toMatchObject({ subject: 'maths', band: 2 });
  await next(page);
  await expect(page.getByText(/^Choose an answer\./)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Listen', exact: true })).toHaveCount(0);
  const order = await main(page).locator('fieldset label').allTextContents();
  expect(order.at(-1)).toBe(UNKNOWN);
  await noSeriousProblems(page, 'question');
  await pick(page, UNKNOWN);
  await next(page);

  // Back, with the answer still there, the options in the same order, and by keyboard.
  await at(page, 2);
  await page.getByRole('button', { name: 'Back' }).click();
  await at(page, 1);
  expect(await main(page).locator('fieldset label').allTextContents()).toEqual(order);
  await expect(page.getByRole('radio', { name: UNKNOWN })).toBeChecked();
  await page.getByRole('radio', { name: first.options.find((o) => o.right)!.text, exact: true }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await at(page, 2);
  const second = await shown(page);
  await pick(page, second.options.find((o) => !o.right)!.text);
  await next(page);
  await at(page, 3);
  const third = await shown(page);

  // Stop, see it on Learn and on Home, reload, go on with the same question.
  await page.getByRole('link', { name: 'Stop for now' }).click();
  await expect(main(page).getByText('You stopped at question 3')).toBeVisible();
  await noSeriousProblems(page, 'waiting');
  await page.goto('./#/learn');
  await expect(main(page).getByText('You stopped at question 3. Your answers are kept.')).toBeVisible();
  await page.goto('./#/');
  await page.reload();
  await main(page).getByRole('link', { name: /^Find your starting point/ }).click();
  await main(page).getByRole('link', { name: 'Continue' }).click();
  await at(page, 3);
  await page.reload();
  await expect(h1(page, 'Question 3 of at most 7')).toBeVisible();
  expect((await shown(page)).id).toBe(third.id);

  await answerAll(page, 3, (q) => q.subject === 'maths' || q.band <= 2);
  await expect(h1(page, 'Your starting points')).toBeFocused();
  await noSeriousProblems(page, 'results');
  // One lesson first, with the only filled button. Everything else is closed.
  await expect(main(page).getByText('You want to get better with numbers, and this fits what you answered.')).toBeVisible();
  await expect(main(page).locator('.ll-button--primary')).toHaveText(['Open the lesson']);
  await expect(main(page).locator('details[open]')).toHaveCount(0);
  const places = await main(page).locator('.learn-start-point').getByRole('status').allTextContents();
  expect(new Set(places).size).toBe(5);
  await openAll(page);
  await expect(main(page).getByRole('button', { name: /^Easier/ })).toHaveCount(5);
  await expect(main(page).getByText(/fail|grade|score|level \d of|\blow\b/i)).toHaveCount(0);
  await expect(main(page).getByText('You went back and changed 1 answer.')).toBeVisible();

  // The member's choice wins, and stays.
  const maths = point(page, 'Maths');
  const suggested = await maths.getByRole('status').innerText();
  await maths.getByRole('button', { name: 'Harder: Maths' }).click();
  await expect(maths.getByText(`You chose this. The questions suggested “${suggested}”.`)).toBeVisible();
  const mine = await maths.getByRole('status').innerText();
  expect(mine).not.toBe(suggested);
  await page.reload();
  await expect(maths.getByText(mine, { exact: true })).toBeVisible();
  await openAll(page);
  await maths.getByRole('button', { name: 'Use the suggestion' }).click();
  await expect(maths.getByText(suggested, { exact: true })).toBeVisible();
  await maths.getByRole('button', { name: 'Harder: Maths' }).click();
  await expect(maths.getByRole('listitem').getByRole('link').first()).toBeVisible();

  // A starting point closes nothing.
  await expect(main(page).getByRole('link', { name: 'Look at all lessons' })).toHaveAttribute('href', '#/learn/find');

  await main(page).locator('.learn-start-look summary').nth(1).click();
  await expect(main(page).getByText('The right answer', { exact: true }).first()).toBeVisible();
  await expect(main(page).getByText(second.options.find((o) => o.right)!.text, { exact: true }).first()).toBeVisible();
  await noSeriousProblems(page, 'looking back');

  // On Learn the starting points, on Home nothing.
  await page.goto('./#/learn');
  await expect(main(page).getByRole('region', { name: 'Your starting points' }).getByText(mine)).toBeVisible();
  await noSeriousProblems(page, 'Learn with starting points');
  await page.goto('./#/');
  await expect(main(page).getByRole('link', { name: /^Find your starting point/ })).toHaveCount(0);

  // A second session goes on from there, and the choice still stands.
  await page.goto('./#/learn/start');
  await main(page).getByRole('button', { name: 'Start session 2 of 3' }).click();
  await at(page, 1);
  await page.goto('./#/learn/start/results');
  await expect(main(page).getByText(/^You are in the middle of session 2/)).toBeVisible();
  await main(page).getByRole('link', { name: 'Continue' }).click();
  await answerAll(page, 1, () => false);
  await expect(maths.getByText(mine, { exact: true })).toBeVisible();
});

test('“I don’t know” all the way ends kindly, and everything can be deleted', async ({ page }) => {
  await firstRun(page);
  await begin(page);
  await answerAll(page, 1, () => false);
  await expect(point(page, 'Maths').getByRole('status')).toHaveText('Counting, adding and taking away');
  await openAll(page);
  await expect(main(page).getByText(/^You said “I don’t know this yet” \d times\.$/)).toBeVisible();
  const easier = main(page).getByRole('button', { name: 'Easier: Maths' });
  for (let i = 0; i < 5 && (await easier.getAttribute('aria-disabled')) !== 'true'; i++) await easier.click();
  await expect(easier).toHaveAttribute('aria-disabled', 'true');
  await main(page).getByRole('button', { name: 'Delete my answers' }).click();
  await noSeriousProblems(page, 'deleting');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(h1(page, 'Your starting points')).toBeVisible();
  await main(page).getByRole('button', { name: 'Delete my answers' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(main(page).getByRole('link', { name: 'Take a look' })).toBeVisible();
  await page.goto('./#/learn/start/results');
  await expect(h1(page, 'Find your starting point')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
});

test('reads aloud only with a voice of the device itself', async ({ page }) => {
  await page.addInitScript(() => {
    const said: string[] = [];
    const target = new EventTarget();
    Object.assign(window, { said, SpeechSynthesisUtterance: class { constructor(public text: string) {} } });
    Object.defineProperty(window, 'speechSynthesis', {
      value: Object.assign(target, {
        getVoices: () => [{ name: 'Far', lang: 'en-GB', localService: false, default: true }, { name: 'Near', lang: 'en-US', localService: true, default: false }],
        speak: (u: { text: string; voice: { name: string } }) => said.push(`${u.voice.name}: ${u.text}`),
        cancel: () => said.push('stopped'),
      }),
    });
  });
  await firstRun(page);
  await begin(page);
  await at(page, 1);
  const q = await shown(page);
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
  expect(await said()).toContain(`Near: ${spoken(q.prompt)}`);
  expect((await said()).at(-1)).toBe(`Near: Answer 5: ${UNKNOWN}`);
  await expect(page.getByRole('button', { name: 'Stop reading' })).toBeVisible();
  await pick(page, UNKNOWN);
  await next(page);
  await at(page, 2);
  expect((await said()).at(-1)).toBe('stopped');
  await expect(page.getByRole('button', { name: 'Listen', exact: true })).toBeVisible();
  await answerAll(page, 2, () => true);
  await openAll(page);
  await expect(main(page).getByText('You listened to 1 of 7 questions.')).toBeVisible();
});

for (const [colorScheme, dir] of [['light', 'ltr'], ['dark', 'rtl']] as const)
  test(`every page at 320px with text at 200%, ${colorScheme}, ${dir}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await firstRun(page);
    await page.evaluate(() => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: 200 })));
    await page.reload();
    const turn = () => page.evaluate((d) => { document.documentElement.dir = d; }, dir);
    await page.goto('./#/learn/start');
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible();
    await turn();
    await fits(page, 'invitation');
    await noSeriousProblems(page, 'invitation');
    await begin(page);
    await answerAll(page, 1, () => true, async (n) => {
      await fits(page, `question ${n}`);
      if (n < 3) await noSeriousProblems(page, `question ${n}`);
    });
    await expect(main(page).locator('summary').first()).toBeVisible();
    for (const s of await main(page).locator('summary').all()) await s.click(); // In the order of the page, so that inner ones are visible by then.
    await fits(page, 'results');
    await noSeriousProblems(page, 'results');
    await page.goto('./#/learn');
    await expect(main(page).getByRole('link', { name: 'See your lessons' })).toBeVisible();
    await fits(page, 'Learn');
    await page.goto('./#/learn/start/how');
    await expect(h1(page, 'How this works')).toBeVisible();
    await fits(page, 'how');
    await noSeriousProblems(page, 'how');
  });

/** Writes a record as the app would, to see questions that otherwise turn up only by chance. */
async function keep(page: Page, asked: Question[], finished: boolean) {
  const at = '2026-12-27T10:00:00.000Z';
  const value = {
    version: 1, seed: 'test', learner: 'adult', goal: 'maths', chosen: {}, sessions: [finished ? { startedAt: at, finishedAt: at } : { startedAt: at }],
    answers: asked.map((q) => ({ id: q.id, subject: q.subject, band: q.band, session: 1, choice: -1, right: false, seconds: 5, changed: 0, listened: false })),
  };
  await page.evaluate(async (v) => {
    const db = await new Promise<IDBDatabase>((done, fail) => {
      const r = indexedDB.open('lifelink');
      r.onsuccess = () => done(r.result);
      r.onerror = () => fail(r.error);
    });
    await new Promise((done) => {
      const t = db.transaction('standard', 'readwrite');
      t.objectStore('standard').put({ store: 'learn/start', key: 'mine', value: v });
      t.oncomplete = done;
    });
    db.close();
  }, value);
}

for (const colorScheme of ['light', 'dark'] as const)
  test(`every question fits at 320px with text at 200%, ${colorScheme}`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await firstRun(page);
    await page.evaluate(() => localStorage.setItem('lifelink:settings', JSON.stringify({ textSize: 200 })));
    await keep(page, questions, true);
    await page.goto('./#/learn/start/results');
    await page.reload();
    await expect(main(page).locator('.learn-start-look summary')).toHaveCount(questions.length);
    await page.evaluate(() => document.querySelectorAll('main details').forEach((d) => { (d as HTMLDetailsElement).open = true; }));
    await fits(page, 'all questions');
    await noSeriousProblems(page, 'all questions');
    // And as a question, where the words are larger.
    for (const q of questions.filter((x) => x.figure)) {
      await keep(page, [q], false);
      await page.goto('./#/learn/start/question');
      await page.reload();
      await main(page).getByRole('button', { name: 'Back' }).click();
      await at(page, 1);
      expect((await shown(page)).id).toBe(q.id);
      await fits(page, q.id);
      await noSeriousProblems(page, q.id);
    }
  });

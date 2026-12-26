import { readFile } from 'node:fs/promises';
import { expect, firstRun, PASSCODE, test } from './helpers';
import { plays, sound, watchAudio } from './sound';

// A pretend microphone, which needs a browser of its own.
test.use({ permissions: ['microphone'], launchOptions: { executablePath: process.env.LIFELINK_CHROMIUM || undefined, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } });
test('a recording stops the music, is kept when the page is left, and becomes a file', async ({ page }) => {
  await watchAudio(page);
  await firstRun(page, { passcode: PASSCODE });
  await page.goto('./#/create/music/anthology-1');
  await page.getByRole('button', { name: 'Play album' }).click();
  await plays(page, 'rejoice.mp3');
  await page.goto('./#/create/make');
  await page.getByRole('button', { name: 'Record', exact: true }).click();
  await page.getByRole('button', { name: 'Start recording' }).click();
  await expect(page.getByText('Recording now.')).toBeVisible();
  expect((await sound(page))!.playing).toBe(false);
  await expect(page.getByRole('timer')).toHaveText('0:02');
  await page.getByRole('link', { name: 'Make', exact: true }).click();
  await page.getByRole('link', { name: /^Recording, / }).click();
  const player = page.getByRole('main').locator('audio');
  await expect.poll(() => player.evaluate((a: HTMLAudioElement) => a.readyState)).toBeGreaterThan(0);
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save as a file' }).click();
  expect((await file).suggestedFilename()).toMatch(/^Recording, .*\.(webm|m4a)$/);
  expect((await readFile(await (await file).path())).length).toBeGreaterThan(1000);
});

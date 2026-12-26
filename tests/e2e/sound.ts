import type { Page } from '@playwright/test';
import { expect } from './helpers';

/** The app's own audio element is not on the page, so the test keeps hold of it. */
export const watchAudio = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { sounds: HTMLAudioElement[] };
  w.sounds = [];
  const Real = window.Audio;
  window.Audio = class extends Real {
    constructor(src?: string) {
      super(src);
      w.sounds.push(this);
    }
  } as typeof Audio;
});
export const sound = (page: Page) => page.evaluate(() => {
  const a = (window as unknown as { sounds: HTMLAudioElement[] }).sounds.find((x) => x.currentSrc);
  return a ? { playing: !a.paused && !a.ended, at: a.currentTime, src: a.currentSrc.split('/').pop()! } : undefined;
});
export const plays = async (page: Page, file: string) => {
  await expect.poll(() => sound(page)).toMatchObject({ playing: true, src: file });
  const before = (await sound(page))!.at;
  await expect.poll(async () => (await sound(page))!.at).toBeGreaterThan(before);
};

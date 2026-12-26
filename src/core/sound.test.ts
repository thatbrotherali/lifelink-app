import { expect, it, vi } from 'vitest';
import { claimSound, interruptSound, soundInterruption } from './sound';

it('lets one sound play at a time', () => {
  const music = vi.fn();
  const video = vi.fn();
  claimSound(music);
  claimSound(music);
  expect(music).not.toHaveBeenCalled();
  const release = claimSound(video)!;
  expect(music).toHaveBeenCalledOnce();
  release();
  claimSound(music);
  expect(video).not.toHaveBeenCalled();
});

it('stops for a call or SOS and refuses new sound until both are over', () => {
  const music = vi.fn();
  claimSound(music);
  const callOver = interruptSound('call');
  const sosOver = interruptSound('sos');
  expect(music).toHaveBeenCalledOnce();
  expect(soundInterruption()).toBe('sos');
  sosOver();
  expect(claimSound(music)).toBeUndefined();
  callOver();
  callOver();
  expect(soundInterruption()).toBeUndefined();
  expect(claimSound(music)).toBeTypeOf('function');
});

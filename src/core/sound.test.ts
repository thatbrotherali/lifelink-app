import { expect, it, vi } from 'vitest';
import { alerts } from './alerts';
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

it('SOS quiet mode stops sound and keeps it off until switched off', () => {
  const stop = vi.fn();
  claimSound(stop);
  alerts.setQuiet(true);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(claimSound(stop)).toBeUndefined();
  // A call that ends meanwhile does not bring sound back.
  interruptSound('call')();
  expect(soundInterruption()).toBe('sos');
  alerts.setQuiet(false);
  expect(claimSound(stop)).toBeDefined();
});

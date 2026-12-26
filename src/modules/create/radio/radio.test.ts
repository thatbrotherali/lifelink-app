import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { claimSound, interruptSound } from '@/core';
import { all, LICENCES } from '../films/films';
import { strings } from '../strings';
import { again, closeRadio, onAir, radioOff, setRadioOff, stations, stop, tune } from './radio';

describe('stations and films', () => {
  const en = strings.en as Record<string, string>;
  it('are described, secure, and carry their credit', () => {
    for (const s of stations) {
      expect(s.stream).toMatch(/^https:/);
      expect(en[`create.radio.about.${s.id}`]).toBeTruthy();
    }
    for (const f of all) {
      expect(new URL(f.file).host).toBe('archive.org');
      expect(en[`create.film.about.${f.id}`]).toBeTruthy();
      expect(en[`create.film.for.${f.id}`]).toBeTruthy();
      expect(f.credit).toBeTruthy();
      expect(f.licence === 'public' || LICENCES[f.licence]).toBeTruthy();
    }
  });
});

describe('radio', () => {
  let audio: HTMLAudioElement;
  const [one, two] = [stations[0]!, stations[1]!];
  const now = () => [onAir.get()?.station.id, onAir.get()?.status, onAir.get()?.problem];
  const fire = (type: string) => audio.dispatchEvent(new Event(type));
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLAudioElement) {
      audio = this;
      return Promise.resolve();
    });
  });
  afterEach(() => {
    closeRadio();
    vi.useRealTimers();
  });

  it('disconnects when stopped, and changes station', () => {
    tune(one);
    expect(now()).toEqual([one.id, 'loading', undefined]);
    fire('playing');
    expect(now()).toEqual([one.id, 'playing', undefined]);
    tune(two);
    fire('playing');
    expect(now()).toEqual([two.id, 'playing', undefined]);
    expect(audio.src).toBe(two.stream);
    stop();
    expect(now()).toEqual([two.id, 'stopped', undefined]);
    expect(audio.hasAttribute('src')).toBe(false);
  });
  it('steps aside for other sound, a call and SOS, and does not come back by itself', () => {
    tune(one);
    claimSound(() => undefined);
    expect(now()[1]).toBe('stopped');
    again();
    const done = interruptSound('sos');
    expect(now()[1]).toBe('stopped');
    again();
    expect(now()).toEqual([one.id, 'stopped', 'sos']);
    done();
    expect(now()).toEqual([one.id, 'stopped', undefined]);
  });
  it('says so when a station sends nothing or breaks off', () => {
    tune(one);
    vi.advanceTimersByTime(20_001);
    expect(now()).toEqual([one.id, 'failed', 'missing']);
    again();
    fire('playing');
    fire('error');
    expect(now()).toEqual([one.id, 'failed', 'missing']);
    expect(audio.hasAttribute('src')).toBe(false);
  });
  it('stops at the chosen time', () => {
    tune(one);
    fire('playing');
    setRadioOff(15);
    vi.advanceTimersByTime(15 * 60_000 + 100);
    expect(now()[1]).toBe('stopped');
    expect(radioOff.get()).toBeUndefined();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { interruptSound } from '@/core';
import { albumById, albums, allTracks } from './catalogue';
import { stripes } from './coverShape';
import { close, hasNext, next, pause, place, playFrom, playing, previous, resume, seek, setSleep, sleep, toggle } from './player';

describe('catalogue', () => {
  it('has both albums in their released order, and says what is missing', () => {
    expect(albums.map((a) => [a.tracks.length, a.missing])).toEqual([[23, ['Trio']], [9, []]]);
    expect(albumById('ease-your-mind')!.tracks.map((x) => x.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(albumById('anthology-1')!.tracks.map((x) => x.number)).not.toContain(13);
    for (const x of allTracks) expect(x.file).toBe(`media/music/${x.id}.mp3`);
  });
  it('draws a gap where a track is missing', () => {
    expect(stripes(albumById('anthology-1')!).flatMap((s, i) => (s.track ? [] : [i + 1]))).toEqual([13]);
  });
});

describe('player', () => {
  const album = albumById('ease-your-mind')!;
  const at = (n: number) => album.tracks[n - 1]!.track;
  const now = () => [playing.get()?.track.id, playing.get()?.status];
  /** jsdom has the audio element but plays nothing, so the browser's part is acted out here. */
  let audio: HTMLAudioElement;
  let paused = true;
  const fire = (type: string) => audio.dispatchEvent(new Event(type));
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLAudioElement) {
      audio = this;
      paused = false;
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLAudioElement) {
      if (!paused) {
        paused = true;
        this.dispatchEvent(new Event('pause'));
      }
    });
  });
  afterEach(() => {
    close();
    vi.useRealTimers();
  });

  it('goes through the chosen album, stops at its end and does not begin again', () => {
    playFrom(album, at(8));
    fire('playing');
    expect(now()).toEqual([at(8).id, 'playing']);
    fire('ended');
    expect(now()).toEqual([at(9).id, 'loading']);
    expect(hasNext()).toBe(false);
    fire('playing');
    const plays = vi.mocked(HTMLMediaElement.prototype.play).mock.calls.length;
    fire('ended');
    expect(now()).toEqual([at(9).id, 'finished']);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(plays);
    toggle();
    expect(now()).toEqual([at(1).id, 'loading']);
  });

  it('keeps being paused when the member skips while paused', () => {
    playFrom(album, at(2));
    fire('playing');
    pause();
    next();
    expect(now()).toEqual([at(3).id, 'paused']);
    previous();
    expect(now()).toEqual([at(2).id, 'paused']);
    audio.currentTime = 9;
    previous();
    expect([now()[0], audio.currentTime]).toEqual([at(2).id, 0]);
    seek(9_999);
    expect(place.get().at).toBe(at(2).seconds);
  });

  it('stops for a call, waits until it ends, and does not start again by itself', () => {
    playFrom(album, at(1));
    fire('playing');
    const over = interruptSound('call');
    expect(now()[1]).toBe('paused');
    resume();
    expect(playing.get()).toMatchObject({ status: 'paused', problem: 'call' });
    over();
    expect(playing.get()?.problem).toBeUndefined();
    expect(now()[1]).toBe('paused');
    resume();
    expect(now()[1]).toBe('loading');
  });

  it('stops by the timer, also when only the music itself still wakes the page', () => {
    vi.useFakeTimers();
    playFrom(album, at(1));
    fire('playing');
    setSleep(15);
    vi.advanceTimersByTime(14 * 60_000);
    expect(now()[1]).toBe('playing');
    vi.setSystemTime(Date.now() + 2 * 60_000);
    fire('timeupdate');
    expect(now()[1]).toBe('paused');
    expect(sleep.get()).toBeUndefined();
  });

  it('stops after this track when asked, ready for the next one', () => {
    playFrom(album, at(1));
    fire('playing');
    setSleep('track');
    fire('ended');
    expect(now()).toEqual([at(2).id, 'paused']);
  });

  it('says when a track cannot be played, and does not run through the rest', () => {
    playFrom(album, at(1));
    fire('error');
    expect(playing.get()).toMatchObject({ track: at(1), status: 'failed', problem: 'missing' });
  });
});

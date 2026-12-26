/**
 * The one music player. It lives outside the pages, so music goes on while the member moves around.
 * It plays the album the member chose, from the track they chose, and stops after the last one.
 * It never starts by itself: not on opening LifeLink, and not after a call or an SOS.
 */
import { claimSound, onSoundInterruption, soundInterruption } from '@/core';
import { platform } from '@/platform';
import { Observable } from '../observable';
import { addressOf, artist, type Album, type Track } from './catalogue';
import { recent } from './recent';
import { saved, savedFile } from './saved';
import { coverPicture } from './coverShape';

export type Sleep = { is: 'at'; time: number; minutes: number } | { is: 'track' };
export interface Playing {
  album: Album;
  track: Track;
  status: 'loading' | 'playing' | 'paused' | 'finished' | 'failed';
  /** Text: `create.player.problem.<problem>`. */
  problem?: 'offline' | 'missing' | 'blocked' | 'call' | 'sos';
}
export const playing = new Observable<Playing | undefined>(undefined);
export const place = new Observable<{ at: number; of: number }>({ at: 0, of: 0 });
export const volume = new Observable<number>(1);
export const sleep = new Observable<Sleep | undefined>(undefined);

let audio: HTMLAudioElement | undefined;
let objectUrl: string | undefined;
let release: (() => void) | undefined;
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
/** Counts track changes, so that a slow answer about an earlier track is ignored. */
let turn = 0;

const change = (patch: Partial<Playing>) => {
  const p = playing.get();
  if (p) playing.set({ ...p, problem: undefined, ...patch });
};

function element(): HTMLAudioElement {
  if (audio) return audio;
  const a = new Audio();
  audio = a;
  a.preload = 'metadata';
  a.volume = volume.get();
  a.addEventListener('playing', () => change({ status: 'playing' }));
  a.addEventListener('waiting', () => change({ status: 'loading' }));
  // Also when the device pauses it: headphones pulled out, or a phone call.
  a.addEventListener('pause', () => {
    if (!a.ended && (playing.get()?.status === 'playing' || playing.get()?.status === 'loading')) change({ status: 'paused' });
    showOnLockScreen();
  });
  a.addEventListener('play', showOnLockScreen);
  a.addEventListener('timeupdate', () => {
    showPlace();
    checkSleep();
  });
  a.addEventListener('durationchange', showPlace);
  a.addEventListener('seeked', showPlace);
  a.addEventListener('ended', () => {
    if (sleep.get()?.is === 'track') {
      setSleep(undefined);
      const next = neighbour(1);
      if (next) return load(next, false);
      return finish();
    }
    const next = neighbour(1);
    if (next) start(next);
    else finish();
  });
  a.addEventListener('error', () => {
    if (!a.hasAttribute('src')) return;
    letGo();
    change({ status: 'failed', problem: platform.network.isOnline() ? 'missing' : 'offline' });
  });
  return a;
}

const letGo = () => {
  release?.();
  release = undefined;
};
function showPlace(): void {
  const p = playing.get();
  if (!audio || !p) return;
  const of = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : p.track.seconds;
  place.set({ at: Math.min(audio.currentTime, of), of });
  try {
    navigator.mediaSession?.setPositionState?.({ duration: of, position: Math.min(audio.currentTime, of), playbackRate: 1 });
  } catch {
    /* the lock screen then shows no position */
  }
}

/** The track `step` places further in the chosen album. */
function neighbour(step: number): Track | undefined {
  const p = playing.get();
  if (!p) return undefined;
  const i = p.album.tracks.findIndex((t) => t.track.id === p.track.id);
  return p.album.tracks[i + step]?.track;
}

function load(track: Track, play: boolean): void {
  const p = playing.get()!;
  const a = element();
  const mine = ++turn;
  playing.set({ album: p.album, track, status: play ? 'loading' : 'paused' });
  place.set({ at: 0, of: track.seconds });
  if (play) void recent.put('track', { album: p.album.id, track: track.id }).catch(() => undefined);
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = undefined;
  // The service worker plays saved tracks. Where there is none yet, the saved file is used directly.
  if (saved.get()?.has(track.id) && !navigator.serviceWorker?.controller) {
    a.removeAttribute('src');
    void savedFile(track).catch(() => undefined).then((file) => {
      if (mine !== turn) return;
      if (file) objectUrl = URL.createObjectURL(file);
      a.src = objectUrl ?? addressOf(track);
      if (play) begin();
    });
  } else {
    a.src = addressOf(track);
    if (play) begin();
  }
  describe();
}

function begin(): void {
  const a = element();
  const free = claimSound(pause);
  if (!free) {
    a.pause();
    return change({ status: 'paused', problem: soundInterruption() });
  }
  release = free;
  const mine = turn;
  a.play().catch((error: Error) => {
    // A missing file is reported by the "error" event, and an interrupted start needs no message.
    if (mine === turn && error.name === 'NotAllowedError') change({ status: 'paused', problem: 'blocked' });
  });
}

const start = (track: Track) => load(track, true);

function finish(): void {
  letGo();
  setSleep(undefined);
  change({ status: 'finished' });
  showOnLockScreen();
}

/** Starts an album at a track. Playing the track that is already chosen carries on where it was. */
export function playFrom(album: Album, track: Track): void {
  const p = playing.get();
  if (p?.album.id === album.id && p.track.id === track.id && p.status !== 'finished' && p.status !== 'failed') return resume();
  playing.set({ album, track, status: 'loading' });
  start(track);
}

export function resume(): void {
  const p = playing.get();
  if (!p) return;
  if (p.status === 'finished') return start(p.album.tracks[0]!.track);
  if (p.status === 'failed') return start(p.track);
  change({ status: 'loading' });
  begin();
}

export function pause(): void {
  letGo();
  audio?.pause();
  if (playing.get()?.status === 'loading') change({ status: 'paused' });
}

export const toggle = (): void => {
  const s = playing.get()?.status;
  if (s === 'playing' || s === 'loading') pause();
  else resume();
};

export const hasNext = (): boolean => neighbour(1) !== undefined;
/** Keeps playing if it was, and stays paused if it was paused. */
function go(track: Track | undefined): void {
  const s = playing.get()?.status;
  if (track) load(track, s === 'playing' || s === 'loading');
}
export const next = (): void => go(neighbour(1));
/** As on most players: first back to the start of this track, then to the one before. */
export function previous(): void {
  const before = neighbour(-1);
  if (!before || (audio?.currentTime ?? 0) > 3) return seek(0);
  go(before);
}

export function seek(to: number): void {
  if (!audio) return;
  audio.currentTime = Math.max(0, Math.min(to, place.get().of));
  showPlace();
}

/** Stops, forgets the album and removes the small player. */
export function close(): void {
  turn++;
  letGo();
  setSleep(undefined);
  audio?.pause();
  audio?.removeAttribute('src');
  audio?.load();
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = undefined;
  playing.set(undefined);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
  }
}

/* ---- Volume ---- */

/** iPhones and iPads ignore a page's volume: only the buttons on the side work there. */
export const canSetVolume = (() => {
  let answer: boolean | undefined;
  return () => {
    if (answer === undefined) {
      const test = new Audio();
      test.volume = 0.5;
      answer = test.volume === 0.5;
    }
    return answer;
  };
})();
export function setVolume(to: number): void {
  volume.set(Math.max(0, Math.min(1, to)));
  if (audio) audio.volume = volume.get();
}

/* ---- Sleep timer ---- */

export function setSleep(wanted: number | 'track' | undefined): void {
  clearTimeout(sleepTimer);
  if (typeof wanted === 'number') {
    sleep.set({ is: 'at', time: Date.now() + wanted * 60_000, minutes: wanted });
    sleepTimer = setTimeout(checkSleep, wanted * 60_000 + 50);
  } else sleep.set(wanted ? { is: 'track' } : undefined);
}
/** Also asked while playing, because phones slow down timers when the screen is off. */
function checkSleep(): void {
  const s = sleep.get();
  if (s?.is !== 'at' || Date.now() < s.time) return;
  setSleep(undefined);
  pause();
}

/* ---- Lock screen, headphone buttons and keyboards ---- */

function describe(): void {
  const p = playing.get();
  if (!p || !('mediaSession' in navigator)) return;
  const session = navigator.mediaSession;
  const words = { title: p.track.title, artist, album: p.album.title };
  session.metadata = new MediaMetadata(words);
  const mine = turn;
  void coverPicture(p.album).then((src) => {
    if (src && mine === turn) session.metadata = new MediaMetadata({ ...words, artwork: [{ src, sizes: '512x512', type: 'image/png' }] });
  });
  const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
    ['play', resume],
    ['pause', pause],
    ['stop', close],
    ['previoustrack', previous],
    ['nexttrack', neighbour(1) ? next : null],
    ['seekto', (d) => d.seekTime !== undefined && seek(d.seekTime)],
    ['seekbackward', (d) => seek((audio?.currentTime ?? 0) - (d.seekOffset ?? 10))],
    ['seekforward', (d) => seek((audio?.currentTime ?? 0) + (d.seekOffset ?? 10))],
  ];
  for (const [action, handler] of actions) {
    try {
      session.setActionHandler(action, handler);
    } catch {
      /* this browser does not know the button */
    }
  }
}
function showOnLockScreen(): void {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audio?.paused ? 'paused' : 'playing';
}

// "Music waits until the call ends" is no longer true once it has ended.
onSoundInterruption(() => {
  const problem = playing.get()?.problem;
  if (!soundInterruption() && (problem === 'call' || problem === 'sos')) change({});
});

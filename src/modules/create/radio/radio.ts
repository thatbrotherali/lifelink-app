/**
 * Live radio. Like the music player it lives outside the pages. Pausing really disconnects: a stopped station
 * sends nothing and learns nothing. It never starts, and never starts again, by itself.
 */
import { claimSound, onSoundInterruption, soundInterruption } from '@/core';
import { platform } from '@/platform';
import { Observable } from '../observable';
import stations from './stations.json';

export type Station = (typeof stations)[number];
export { stations };

export interface OnAir {
  station: Station;
  status: 'loading' | 'playing' | 'stopped' | 'failed';
  /** Text: `create.radio.problem.<problem>`. */
  problem?: 'offline' | 'missing' | 'blocked' | 'call' | 'sos';
}
export const onAir = new Observable<OnAir | undefined>(undefined);
export const radioOff = new Observable<{ time: number; minutes: number } | undefined>(undefined);

/** A station that sends nothing for this long is reported, not waited for in silence. */
const PATIENCE = 20_000;
let audio: HTMLAudioElement | undefined;
let release: (() => void) | undefined;
let waiting: ReturnType<typeof setTimeout> | undefined;
let offTimer: ReturnType<typeof setTimeout> | undefined;

const change = (status: OnAir['status'], problem?: OnAir['problem']) => {
  const now = onAir.get();
  if (now) onAir.set({ station: now.station, status, problem });
  if ('mediaSession' in navigator && now) navigator.mediaSession.playbackState = status === 'playing' || status === 'loading' ? 'playing' : 'paused';
};
const live = () => onAir.get()?.status === 'playing' || onAir.get()?.status === 'loading';

function disconnect(): void {
  clearTimeout(waiting);
  release?.();
  release = undefined;
  audio?.pause();
  audio?.removeAttribute('src');
  audio?.load();
}
const fail = () => {
  if (!live()) return;
  disconnect();
  change('failed', platform.network.isOnline() ? 'missing' : 'offline');
};
const beginWaiting = () => {
  clearTimeout(waiting);
  waiting = setTimeout(fail, PATIENCE);
};

function element(): HTMLAudioElement {
  if (audio) return audio;
  const a = new Audio();
  audio = a;
  a.preload = 'none';
  a.addEventListener('playing', () => {
    clearTimeout(waiting);
    if (live()) change('playing');
  });
  a.addEventListener('waiting', () => {
    if (!live()) return;
    change('loading');
    beginWaiting();
  });
  // Headphones pulled out, or a phone call: the device paused it.
  a.addEventListener('pause', () => {
    if (live() && a.hasAttribute('src')) stop();
  });
  a.addEventListener('ended', fail);
  a.addEventListener('error', () => a.hasAttribute('src') && fail());
  a.addEventListener('timeupdate', checkOff);
  return a;
}

export function tune(station: Station): void {
  const a = element();
  if (live()) {
    onAir.set({ station: onAir.get()!.station, status: 'stopped' });
    disconnect();
  }
  const free = claimSound(stop);
  onAir.set({ station, status: 'loading' });
  if (!free) return change('stopped', soundInterruption());
  release = free;
  a.src = station.stream;
  beginWaiting();
  describe(station);
  change('loading');
  a.play().catch((error: Error) => {
    if (error.name !== 'NotAllowedError' || onAir.get()?.station !== station) return;
    disconnect();
    change('stopped', 'blocked');
  });
}

export function stop(): void {
  if (!live()) return;
  change('stopped');
  disconnect();
  setRadioOff(undefined);
}
export const again = (): void => {
  const now = onAir.get();
  if (now) tune(now.station);
};
/** Stops and removes the small player. */
export function closeRadio(): void {
  stop();
  setRadioOff(undefined);
  onAir.set(undefined);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
  }
}

export function setRadioOff(minutes: number | undefined): void {
  clearTimeout(offTimer);
  radioOff.set(minutes ? { time: Date.now() + minutes * 60_000, minutes } : undefined);
  if (minutes) offTimer = setTimeout(checkOff, minutes * 60_000 + 50);
}
/** Also asked while playing, because phones slow down timers when the screen is off. */
function checkOff(): void {
  const off = radioOff.get();
  if (off && Date.now() >= off.time) stop();
}

function describe(station: Station): void {
  if (!('mediaSession' in navigator)) return;
  const session = navigator.mediaSession;
  session.metadata = new MediaMetadata({ title: station.name, artist: station.from });
  const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
    ['play', again], ['pause', stop], ['stop', closeRadio],
    ['previoustrack', null], ['nexttrack', null], ['seekto', null], ['seekbackward', null], ['seekforward', null],
  ];
  for (const [action, handler] of actions) {
    try {
      session.setActionHandler(action, handler);
    } catch {
      /* this browser does not know the button */
    }
  }
}

// "You are in a call" is no longer true once it has ended.
onSoundInterruption(() => {
  const now = onAir.get();
  if (!soundInterruption() && (now?.problem === 'call' || now?.problem === 'sos')) change('stopped');
});

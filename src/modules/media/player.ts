/**
 * Plays chapters, episodes, concerts and live radio. It lives outside the pages, so sound goes on while the member
 * moves around. It never starts by itself, and it stops after the last part of what was chosen: nothing is put on next.
 */
import { claimSound, onSoundInterruption, soundInterruption } from '@/core';
import { platform } from '@/platform';
import { count, places } from './store';
import { keyOf, type Opened, type Part } from './types';

export interface Now {
  opened: Opened;
  part: number;
  status: 'loading' | 'playing' | 'paused' | 'finished' | 'failed';
  problem?: 'offline' | 'missing' | 'blocked' | 'call' | 'sos';
}
class Value<T> {
  private listeners = new Set<() => void>();
  constructor(private value: T) {}
  get = () => this.value;
  set(next: T) {
    this.value = next;
    for (const l of [...this.listeners]) l();
  }
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
}
export const now = new Value<Now | undefined>(undefined);
export const clock = new Value<{ at: number; of: number }>({ at: 0, of: 0 });
export const speed = new Value(1);

let audio: HTMLAudioElement | undefined;
let release: (() => void) | undefined;
let startAt = 0;
let keptAt = 0;
/** Real time spent listening, not the speed or the place in the recording. */
let since: number | undefined;
function tally(on: boolean): void {
  const t = performance.now();
  const item = now.get()?.opened.item;
  if (since !== undefined && item) count(item, Math.round((t - since) / 1000));
  since = on ? t : undefined;
}

export const partOf = (n: Now): Part => n.opened.parts[n.part]!;
const change = (patch: Partial<Now>) => {
  const n = now.get();
  if (n) now.set({ ...n, problem: undefined, ...patch });
};
const letGo = () => {
  release?.();
  release = undefined;
};
const live = () => now.get() && partOf(now.get()!).live;

/** Remembers the place, at most every ten seconds. Radio has none. */
function keep(always = false): void {
  const n = now.get();
  if (!n || live() || !audio || (!always && Math.abs(audio.currentTime - keptAt) < 10)) return;
  keptAt = audio.currentTime;
  if (keptAt < 5 && n.part === 0) return;
  void places.put(keyOf(n.opened.item), { item: n.opened.item, part: n.part, title: partOf(n).title, seconds: Math.floor(keptAt), at: new Date().toISOString() }).catch(() => undefined);
}

function element(): HTMLAudioElement {
  if (audio) return audio;
  const a = new Audio();
  audio = a;
  a.preload = 'none';
  a.addEventListener('loadedmetadata', () => {
    if (startAt && Number.isFinite(a.duration)) a.currentTime = Math.min(startAt, Math.max(0, a.duration - 3));
    startAt = 0;
    a.playbackRate = live() ? 1 : speed.get();
  });
  a.addEventListener('playing', () => {
    tally(true);
    change({ status: 'playing' });
  });
  a.addEventListener('waiting', () => change({ status: 'loading' }));
  a.addEventListener('pause', () => {
    tally(false);
    const s = now.get()?.status;
    if (!a.ended && a.hasAttribute('src') && (s === 'playing' || s === 'loading')) {
      change({ status: 'paused' });
      letGo();
      keep(true);
    }
  });
  a.addEventListener('timeupdate', () => {
    const n = now.get();
    if (!n) return;
    clock.set({ at: a.currentTime, of: Number.isFinite(a.duration) ? a.duration : (partOf(n).seconds ?? 0) });
    keep();
  });
  a.addEventListener('ended', () => {
    const n = now.get();
    if (!n) return;
    // Chapters and tracks belong together. Episodes do not: one was chosen, one is played.
    if (n.opened.item.kind !== 'podcast' && n.part + 1 < n.opened.parts.length) return play(n.opened, n.part + 1);
    letGo();
    void places.delete(keyOf(n.opened.item)).catch(() => undefined);
    change({ status: 'finished' });
  });
  a.addEventListener('error', () => {
    if (!a.hasAttribute('src')) return;
    letGo();
    change({ status: 'failed', problem: platform.network.isOnline() ? 'missing' : 'offline' });
  });
  return a;
}

export function play(opened: Opened, part: number, from = 0): void {
  if (!opened.parts[part]) return;
  tally(false);
  keep(true);
  const a = element();
  const free = claimSound(pause);
  now.set({ opened, part, status: 'loading' });
  clock.set({ at: from, of: opened.parts[part].seconds ?? 0 });
  if (!free) return change({ status: 'paused', problem: soundInterruption() });
  release = free;
  startAt = from;
  keptAt = from;
  a.src = opened.parts[part].url;
  onLockScreen();
  a.play().catch((error: Error) => {
    if (error.name !== 'NotAllowedError' || now.get()?.opened !== opened) return;
    letGo();
    change({ status: 'paused', problem: 'blocked' });
  });
}
export function pause(): void {
  const n = now.get();
  if (!n || !audio) return;
  if (partOf(n).live) {
    tally(false);
    // A paused station would go on sending. Stopping really disconnects.
    letGo();
    audio.removeAttribute('src');
    audio.load();
    return change({ status: 'paused' });
  }
  audio.pause();
}
export function resume(): void {
  const n = now.get();
  if (!n || !audio) return;
  if (partOf(n).live || !audio.hasAttribute('src') || n.status === 'failed') return play(n.opened, n.part, partOf(n).live ? 0 : clock.get().at);
  const free = claimSound(pause);
  if (!free) return change({ problem: soundInterruption() });
  release = free;
  change({ status: 'loading' });
  void audio.play().catch(() => change({ status: 'paused', problem: 'blocked' }));
}
export function step(seconds: number): void {
  if (audio && !live()) audio.currentTime = Math.max(0, Math.min(audio.currentTime + seconds, audio.duration || 0));
}
export function goTo(seconds: number): void {
  if (audio && !live()) audio.currentTime = seconds;
}
export function setSpeed(rate: number): void {
  speed.set(rate);
  if (audio && !live()) audio.playbackRate = rate;
}
export function close(): void {
  tally(false);
  keep(true);
  letGo();
  now.set(undefined);
  audio?.pause();
  audio?.removeAttribute('src');
  audio?.load();
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
}

function onLockScreen(): void {
  const n = now.get();
  if (!('mediaSession' in navigator) || !n) return;
  const { item } = n.opened;
  navigator.mediaSession.metadata = new MediaMetadata({ title: partOf(n).title, artist: item.maker ?? '', album: item.title, artwork: item.image ? [{ src: item.image }] : [] });
  const talk = !partOf(n).live;
  const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
    ['play', resume], ['pause', pause], ['stop', close], ['seekbackward', talk ? () => step(-15) : null], ['seekforward', talk ? () => step(30) : null], ['previoustrack', null], ['nexttrack', null],
  ];
  for (const [name, handler] of actions) {
    try {
      navigator.mediaSession.setActionHandler(name, handler);
    } catch {
      /* this browser does not know the button */
    }
  }
}
onSoundInterruption(() => {
  const p = now.get()?.problem;
  if (!soundInterruption() && (p === 'call' || p === 'sos')) change({ status: 'paused' });
});

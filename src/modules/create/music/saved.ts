/**
 * Tracks the member keeps for listening without a connection. The files are in the browser's cache
 * "lifelink-music", from which public/sw-music.js plays them. Nothing is kept unless it is asked for.
 */
import { platform } from '@/platform';
import { Observable } from '../observable';
import { addressOf, allTracks, type Track } from './catalogue';

const CACHE = 'lifelink-music';
export type SaveProblem = 'offline' | 'missing' | 'no-space' | 'unsupported';

/** Track id to size in bytes. Undefined until it has been read. */
export const saved = new Observable<ReadonlyMap<string, number> | undefined>(undefined);
export interface SaveWork {
  track: Track;
  done: number;
  /** How many more tracks follow this one. */
  waiting: number;
}
export const saving = new Observable<SaveWork | undefined>(undefined);
export const saveProblem = new Observable<SaveProblem | undefined>(undefined);

export const canSave = (): boolean => typeof caches !== 'undefined';

export async function readSaved(): Promise<ReadonlyMap<string, number>> {
  const found = new Map<string, number>();
  // Not caches.open first: that would create an empty one for people who never save anything.
  if (canSave() && (await caches.has(CACHE))) {
    const cache = await caches.open(CACHE);
    for (const track of allTracks) {
      const response = await cache.match(addressOf(track));
      if (response) found.set(track.id, Number(response.headers.get('content-length')) || track.bytes);
    }
  }
  saved.set(found);
  return found;
}

class SaveError extends Error {
  constructor(readonly code: SaveProblem) {
    super(code);
  }
}

async function download(track: Track, signal: AbortSignal, onBytes: (done: number) => void): Promise<Response> {
  const response = await fetch(addressOf(track), { signal, cache: 'no-store' }).catch((error: unknown) => {
    if (signal.aborted) throw error;
    throw new SaveError('offline');
  });
  const type = response.headers.get('content-type') ?? '';
  // Some hosts answer a missing file with an ordinary page.
  if (response.status !== 200 || !response.body || !/^(audio\/|application\/octet-stream)/.test(type)) throw new SaveError('missing');
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let done = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done: end, value } = await reader.read().catch((error: unknown) => {
      if (signal.aborted) throw error;
      throw new SaveError('offline');
    });
    if (end) break;
    parts.push(value);
    onBytes((done += value.length));
  }
  if (done === 0) throw new SaveError('missing');
  return new Response(new Blob(parts, { type }), { headers: { 'Content-Type': type, 'Content-Length': String(done) } });
}

let running: AbortController | undefined;

/** Saves the tracks one after another. What was finished stays if it is stopped or fails. */
export async function saveTracks(tracks: Track[]): Promise<void> {
  if (running) return;
  saveProblem.set(undefined);
  if (!canSave()) return saveProblem.set('unsupported');
  const control = new AbortController();
  running = control;
  try {
    const have = await readSaved();
    const wanted = tracks.filter((t) => !have.has(t.id));
    const space = await platform.storage.estimate();
    if (space && wanted.reduce((n, t) => n + t.bytes, 0) > space.availableBytes) throw new SaveError('no-space');
    for (const [i, track] of wanted.entries()) {
      const show = (done: number) => saving.set({ track, done, waiting: wanted.length - i - 1 });
      show(0);
      const file = await download(track, control.signal, show);
      await (await caches.open(CACHE)).put(addressOf(track), file);
      await readSaved();
    }
  } catch (error) {
    if (!control.signal.aborted) {
      const full = (error as Error)?.name === 'QuotaExceededError';
      saveProblem.set(error instanceof SaveError ? error.code : full ? 'no-space' : 'offline');
    }
  } finally {
    running = undefined;
    saving.set(undefined);
  }
}
export const stopSaving = (): void => running?.abort();

export async function removeSaved(tracks: Track[]): Promise<void> {
  const cache = await caches.open(CACHE);
  for (const t of tracks) await cache.delete(addressOf(t));
  if ((await readSaved()).size === 0) await caches.delete(CACHE);
}
export async function removeAllSaved(): Promise<void> {
  stopSaving();
  if (canSave()) await caches.delete(CACHE);
  saved.set(new Map());
}

/** The file itself, for when no service worker is in charge yet: on a first visit, or in development. */
export async function savedFile(track: Track): Promise<Blob | undefined> {
  if (!canSave()) return undefined;
  return (await caches.match(addressOf(track), { cacheName: CACHE }))?.blob();
}

/** Whether the site has the recordings at all. A copy of LifeLink can be published without them. */
export type Availability = 'checking' | 'here' | 'missing' | 'offline';
export const availability = new Observable<Availability>('checking');
export async function checkAvailability(): Promise<void> {
  if (availability.get() === 'here' && platform.network.isOnline()) return;
  if (!platform.network.isOnline()) return availability.set('offline');
  try {
    const answer = await fetch(new URL('media/music/tracks.json', document.baseURI), { method: 'HEAD', cache: 'no-store' });
    availability.set(answer.ok && /json/.test(answer.headers.get('content-type') ?? '') ? 'here' : 'missing');
  } catch {
    availability.set('offline');
  }
}

/**
 * Decides when messaging runs: only with an account, only while the private space is open (unless the
 * member chose otherwise), and only in one window, because two windows would corrupt the keys.
 * The messaging library itself is loaded here, on demand.
 */
import { deleteDatabase } from './lib/database';
import { vault, type VaultStatus } from '@/core';
import { account, cache, forgetAccount, loadAccount, saveAccount, secrets, type Account } from './account';
import { errorCode, MessagingError, type ErrorCode } from './lib/errors';
import { endSession, type Credentials } from './lib/http';
import { Observable } from './lib/observable';
import type { Messaging } from './live/messaging';

export type Phase =
  | { is: 'loading' }
  | { is: 'none'; note?: 'ended' | 'reset' }
  | { is: 'locked' }
  | { is: 'opening' }
  | { is: 'elsewhere' }
  | { is: 'failed'; code: ErrorCode }
  | { is: 'open'; messaging: Messaging };

export const phase = new Observable<Phase>({ is: 'loading' });
/** For the Home card, which must not load the library. */
export const summary = new Observable<{ unread: number; requests: number } | undefined>(undefined);
/** Named after the device ID: a leftover from an earlier account can then never be in the way. */
export const cryptoPrefix = (deviceId: string) => `lifelink-messages-${deviceId}`;

const LOCK_NAME = 'lifelink:messages';
const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(LOCK_NAME);
(channel as unknown as { unref?: () => void } | undefined)?.unref?.();

let release: (() => void) | undefined;

/** One window at a time. Resolves false if another holds the lock and `wait` runs out. */
function takeWindow(wait: number): Promise<boolean> {
  if (release || !navigator.locks) return Promise.resolve(true);
  return new Promise((resolve) => {
    navigator.locks
      .request(LOCK_NAME, wait ? { signal: AbortSignal.timeout(wait) } : { ifAvailable: true }, (lock) => {
        if (!lock) return resolve(false);
        resolve(true);
        return new Promise<void>((done) => {
          release = () => {
            release = undefined;
            done();
          };
        });
      })
      .catch(() => resolve(false));
  });
}

// Everything that starts or stops messaging goes through one queue, so steps never overlap.
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(step: () => Promise<T>): Promise<T> {
  const next = queue.then(step);
  queue = next.catch(() => undefined);
  return next;
}

async function stop(): Promise<void> {
  const p = phase.get();
  if (p.is === 'open') await p.messaging.close();
  summary.set(undefined);
  release?.();
}

async function open(current: Account, wait = 0): Promise<void> {
  phase.set({ is: 'opening' });
  try {
    if (!(await takeWindow(wait))) return phase.set({ is: 'elsewhere' });
    const secret = await secrets.get('me');
    if (!secret) return await reset('reset');
    const { Messaging } = await import('./live/messaging');
    const messaging = await Messaging.open(current, secret, {
      onSummary: summary.set.bind(summary),
      onSessionEnded: () => void inTurn(() => reset('ended')),
    });
    phase.set({ is: 'open', messaging });
  } catch (error) {
    release?.();
    if (vault.getStatus() === 'locked') return phase.set({ is: 'locked' });
    console.warn('Messaging could not open:', error);
    const code = errorCode(error);
    phase.set({ is: 'failed', code: code === 'other' && navigator.onLine === false ? 'offline' : code });
  }
}

/** Removes everything about the account from this device. */
async function reset(note?: 'ended' | 'reset'): Promise<void> {
  await stop();
  const old = account.get();
  await forgetAccount();
  if (old) for (const part of ['', '-meta']) await deleteDatabase(`${cryptoPrefix(old.deviceId)}::matrix-sdk-crypto${part}`);
  phase.set(note ? { is: 'none', note } : { is: 'none' });
}

async function follow(status: VaultStatus): Promise<void> {
  const current = account.get();
  const p = phase.get();
  if (!current) {
    if (p.is !== 'none') phase.set({ is: 'none' });
  } else if (status === 'unset') {
    // The private data was deleted from Settings, and the keys with it.
    await reset('reset');
  } else if (status === 'unlocked') {
    if (p.is !== 'open' && p.is !== 'elsewhere') await open(current);
  } else if (status === 'locked' && !(p.is === 'open' && current.whileLocked)) {
    await stop();
    phase.set({ is: 'locked' });
  }
}

export const connection = {
  /** Called once at start-up. */
  start(): () => void {
    const update = () => void inTurn(() => follow(vault.getStatus()));
    void inTurn(loadAccount).then(update, () => phase.set({ is: 'failed', code: 'storage' }));
    const stopVault = vault.subscribe(update);
    const onMessage = (e: MessageEvent<string>) => {
      if (e.data === 'move' && phase.get().is === 'open')
        void inTurn(async () => {
          await stop();
          phase.set({ is: 'elsewhere' });
        });
      if (e.data === 'account') void inTurn(loadAccount).then(update);
    };
    channel?.addEventListener('message', onMessage);
    return () => {
      stopVault();
      channel?.removeEventListener('message', onMessage);
    };
  },

  /** Keeps a new sign-in and starts messaging. The private space must be open. */
  adopt: (server: string, c: Credentials): Promise<Messaging> =>
    inTurn(async () => {
      if (account.get()) throw new MessagingError('other', 'an account is already here');
      await cache.clear();
      await secrets.put('me', { accessToken: c.accessToken, storeKey: crypto.getRandomValues(new Uint8Array(32)) });
      const next: Account = {
        server, userId: c.userId, deviceId: c.deviceId, since: new Date().toISOString(),
        onCard: false, receipts: true, whileLocked: false, relayCalls: false,
      };
      await saveAccount(next);
      channel?.postMessage('account');
      await open(next, 5000);
      const p = phase.get();
      if (p.is !== 'open') throw new MessagingError(p.is === 'failed' ? p.code : 'other');
      return p.messaging;
    }),

  retry: (): Promise<void> => inTurn(() => follow(vault.getStatus())),

  /** Moves messaging from another window to this one. */
  useHere: (): Promise<void> =>
    inTurn(async () => {
      const current = account.get();
      if (!current || vault.getStatus() !== 'unlocked') return;
      channel?.postMessage('move');
      await open(current, 8000);
    }),

  /**
   * Ends the session on the server, then removes everything here. If the server cannot be told, nothing
   * is removed unless `anyway` is set. Returns whether the server confirmed.
   */
  signOut: (anyway = false): Promise<boolean> =>
    inTurn(async () => {
      const current = account.get();
      if (!current) return true;
      let told = false;
      try {
        const secret = await secrets.get('me');
        if (secret) {
          await endSession(current.server, secret.accessToken);
          told = true;
        }
      } catch (error) {
        if (!anyway) throw error;
      }
      await reset();
      channel?.postMessage('account');
      return told;
    }),
};

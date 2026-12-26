/**
 * What this device remembers about the messaging account. Loaded at start-up, so it stays small.
 *
 * - `account` (standard): server, member ID and choices. Readable while locked, so the LifeLink card and
 *   the locked page can name the account. Nothing in it gives access to anything.
 * - `session` (private): the access token and the key that opens the encryption database.
 * - `cache` (private): the last known conversations, still encrypted as the server sent them, so that
 *   messages open without a connection.
 * - `outbox` (private): messages waiting to be sent.
 */
import { getStore, type AccountProvider, type AccountState } from '@/core';
import { Observable } from './lib/observable';

export interface Account {
  server: string;
  userId: string;
  deviceId: string;
  since: string;
  /** Put the member ID in the LifeLink card's code. Off until the member says so. */
  onCard: boolean;
  /** Tell others which messages have been read. */
  receipts: boolean;
  /** Keep receiving while the private space is locked. */
  whileLocked: boolean;
  /** Send call sound and picture through the server's relay, which hides this device's network address. */
  relayCalls: boolean;
}
export interface Secrets {
  accessToken: string;
  storeKey: Uint8Array<ArrayBuffer>;
}

const accounts = getStore<Account>('messages', 'account');
export const secrets = getStore<Secrets>('messages', 'session');
export const cache = getStore<unknown>('messages', 'cache');

export const account = new Observable<Account | undefined>(undefined);

export async function loadAccount(): Promise<void> {
  account.set(await accounts.get('me'));
}
export async function saveAccount(next: Account): Promise<void> {
  await accounts.put('me', next);
  account.set(next);
}
export async function updateAccount(patch: Partial<Account>): Promise<void> {
  const current = account.get();
  if (current) await saveAccount({ ...current, ...patch });
}
export async function forgetAccount(): Promise<void> {
  await Promise.all([accounts.clear(), secrets.clear(), cache.clear(), getStore('messages', 'outbox').clear()]);
  account.set(undefined);
}

export function accountProvider(signOut: () => Promise<void>): AccountProvider {
  const signedOut: AccountState = { status: 'signed-out' };
  let from: Account | undefined;
  let state: AccountState = signedOut;
  return {
    id: 'matrix',
    nameKey: 'messages.account.provider',
    managePath: '/messages/account',
    getState() {
      const now = account.get();
      if (now !== from) {
        from = now;
        state = now ? { status: 'signed-in', address: now.userId, hidden: !now.onCard } : signedOut;
      }
      return state;
    },
    subscribe: account.subscribe,
    signOut,
  };
}

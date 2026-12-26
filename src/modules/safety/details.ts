import { useStore, vault, type StoreEntry } from '@/core';
import { platform } from '@/platform';
import { sealedStore } from './sealed';
import type { Confirmation, Details } from './types';

export const details = sealedStore<Details>('details');
const KEY = 'me';

export const emptyDetails = (name = ''): Details => ({ name, contacts: [], geoLink: true, allowUnconfirmed: true, trusted: true });
export const readDetails = () => details.get(KEY);

/** Changes follow one another, so that two quick ones do not overwrite each other. */
let queue: Promise<unknown> = Promise.resolve();
export function changeDetails(change: (now: Details) => Details): Promise<void> {
  const next = queue.then(async () => details.put(KEY, change((await readDetails()) ?? emptyDetails())));
  queue = next.catch(() => undefined);
  return next;
}

export type DetailsState = { status: 'loading' } | { status: 'none' } | { status: 'unreadable' } | { status: 'ready'; details: Details };
export function useDetails(): DetailsState {
  const s = useStore(details);
  if (s.status === 'loading') return { status: 'loading' };
  if (s.status === 'error') return { status: 'unreadable' };
  const found = (s.entries as StoreEntry<Details>[]).find((e) => e.key === KEY)?.value;
  return found ? { status: 'ready', details: found } : { status: 'none' };
}
/** Enough to ask someone for help. */
export const isReady = (d: Details): boolean => !!d.name && d.contacts.length > 0;

/* ---- Was the member confirmed a moment ago? ---- */

export const RECENT = 5 * 60_000;
let last: (Confirmation & { ms: number }) | undefined;

export function noteConfirmed(by: 'device' | 'passcode'): Confirmation {
  const now = new Date();
  last = { by, at: now.toISOString(), ms: now.getTime() };
  return { by, at: last.at };
}
/** Someone who opened the private space hours ago may have put the phone down since. Only minutes count. */
export function recentConfirmation(): Confirmation | undefined {
  if (!last) return undefined;
  const age = Date.now() - last.ms;
  return age >= 0 && age < RECENT ? { by: last.by, at: last.at } : undefined;
}

/** Follows the private space: opening it is a confirmation, locking it ends that. */
export function watchVault(): () => void {
  let before = vault.getStatus();
  const lostPasscode = async () => {
    const now = await readDetails().catch(() => undefined);
    if (!now?.trusted) return;
    if (now.check) void platform.deviceCheck.forget(now.check);
    // Nothing can be confirmed any more, so the way without confirmation must be open.
    await changeDetails((d) => ({ ...d, trusted: false, check: undefined, allowUnconfirmed: true }));
  };
  const follow = () => {
    const status = vault.getStatus();
    if (status === 'unlocked' && before !== 'unlocked') noteConfirmed('passcode');
    if (status !== 'unlocked') last = undefined;
    if (status === 'unset') void lostPasscode().catch(() => undefined);
    before = status;
  };
  if (before === 'unset') void lostPasscode().catch(() => undefined);
  return vault.subscribe(follow);
}

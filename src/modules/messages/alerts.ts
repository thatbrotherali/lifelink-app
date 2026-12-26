/** Lets SOS send through Messages without knowing anything about it. The library is not loaded here. */
import type { AlertChannel, AlertDelivery, ChannelState } from '@/core';
import { account } from './account';
import { phase } from './connection';
import type { Messaging } from './live/messaging';

/** Long enough for a slow connection; after that the message is reported as waiting, and still goes later. */
export const WAIT = 20_000;

const messaging = (): Messaging | undefined => {
  const p = phase.get();
  return p.is === 'open' ? p.messaging : undefined;
};
const NOT_READY: Record<'none' | 'locked' | 'opening' | 'offline' | 'unavailable', ChannelState> = {
  none: { ready: false, reason: 'none' },
  locked: { ready: false, reason: 'locked' },
  opening: { ready: false, reason: 'opening' },
  offline: { ready: false, reason: 'offline' },
  unavailable: { ready: false, reason: 'unavailable' },
};
let ready: ChannelState | undefined;

function getState(): ChannelState {
  const p = phase.get();
  if (p.is === 'open') {
    const link = p.messaging.link.get();
    if (link !== 'online') return NOT_READY[link === 'connecting' ? 'opening' : 'offline'];
    if (!ready?.ready || ready.address !== p.messaging.me) ready = { ready: true, address: p.messaging.me };
    return ready;
  }
  if (p.is === 'loading' || p.is === 'opening') return NOT_READY[account.get() ? 'opening' : 'none'];
  return NOT_READY[p.is === 'none' ? 'none' : p.is === 'locked' ? 'locked' : 'unavailable'];
}

const direct = (m: Messaging) =>
  m.overview.get().conversations.filter((c) => !c.group && c.encrypted && c.other?.state === 'here');

/** Just after unlocking, the connection is there a moment before the list of conversations is. */
const SETTLE = 5_000;
function findRoom(m: Messaging, address: string): Promise<string | undefined> {
  const look = () => direct(m).find((c) => c.other!.id === address)?.id;
  return new Promise((resolve) => {
    const now = look();
    if (now) return resolve(now);
    const finish = (id?: string) => {
      clearTimeout(timer);
      stop();
      resolve(id);
    };
    const timer = setTimeout(finish, SETTLE);
    const stop = m.overview.subscribe(() => { const id = look(); if (id) finish(id); });
  });
}

export const alertChannel: AlertChannel = {
  getState,
  subscribe(listener) {
    let stopLink: (() => void) | undefined;
    const follow = () => {
      stopLink?.();
      const m = messaging();
      const stops = m && [m.link.subscribe(listener), m.overview.subscribe(listener)];
      stopLink = () => stops?.forEach((s) => s());
      listener();
    };
    const stopPhase = phase.subscribe(follow);
    follow();
    return () => {
      stopPhase();
      stopLink?.();
    };
  },
  people: () => {
    const m = messaging();
    return m ? direct(m).map((c) => ({ address: c.other!.id, name: c.other!.name })) : [];
  },
  async send(address, text): Promise<AlertDelivery> {
    const m = messaging();
    if (!m) return 'failed';
    const roomId = await findRoom(m, address);
    if (!roomId) return 'no-conversation';
    try {
      const id = await m.outbox.add({ roomId, text });
      return await new Promise<AlertDelivery>((resolve) => {
        const finish = (r: AlertDelivery) => {
          clearTimeout(timer);
          stop();
          resolve(r);
        };
        const look = () => {
          const item = m.outbox.items.get().find((i) => i.id === id);
          if (!item || item.failed) finish('failed');
          else if (item.eventId) finish('sent');
        };
        const timer = setTimeout(() => finish('waiting'), WAIT);
        const stop = m.outbox.items.subscribe(look);
        look();
      });
    } catch {
      return 'failed';
    }
  },
};

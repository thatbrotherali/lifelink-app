/**
 * What SOS and other areas share, so that no module imports another:
 * - an alert channel, which a messaging module may register so that SOS can send through it;
 * - quiet mode, which tells every module to make no sound while the member may be hiding;
 * - the local emergency number, which any page can offer.
 */
import { onCoreEvent } from './bus';
import { declareStores, getStore } from './storage';

export type ChannelState =
  | { ready: true; address: string }
  /** none: no account. locked: opens with the passcode. opening: a moment. offline: no connection. */
  | { ready: false; reason: 'none' | 'locked' | 'opening' | 'offline' | 'unavailable' };
/** sent: the server has it (not: it was read). waiting: kept here, goes when there is a connection. */
export type AlertDelivery = 'sent' | 'waiting' | 'failed' | 'no-conversation';
export interface AlertPerson {
  address: string;
  name: string;
}
export interface AlertChannel {
  /** The same object until something changes. */
  getState(): ChannelState;
  subscribe(listener: () => void): () => void;
  /** People the member already has a private conversation with. */
  people(): AlertPerson[];
  /** Never throws, and never starts a new conversation. */
  send(address: string, text: string): Promise<AlertDelivery>;
}

const listeners = new Set<() => void>();
const tell = () => {
  for (const l of [...listeners]) l();
};
const none: ChannelState = { ready: false, reason: 'none' };
let channel: AlertChannel | undefined;
let quiet = false;

export const alerts = {
  registerChannel(next: AlertChannel): () => void {
    channel = next;
    const stop = next.subscribe(tell);
    tell();
    return () => {
      stop();
      if (channel === next) channel = undefined;
      tell();
    };
  },
  getChannel: (): AlertChannel | undefined => channel,
  getChannelState: (): ChannelState => channel?.getState() ?? none,
  /** While true, no module may make a sound, vibrate or show a notification. Set by SOS. */
  isQuiet: (): boolean => quiet,
  setQuiet(next: boolean): void {
    if (quiet === next) return;
    quiet = next;
    tell();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};

declareStores('core', { emergency: 'standard' });
const numbers = getStore<string>('core', 'emergency');
let number: string | undefined;
let suggested: string | undefined;
let loaded: Promise<void> | undefined;
const load = async () => {
  number = await numbers.get('number');
  tell();
};

/** Not secret, so it is readable while locked and before anything is set up. */
export const emergencyNumber = {
  /** The member's own, or else the one for the country this device seems to be in. undefined when neither is known. */
  get: (): string | undefined => number ?? suggested,
  /** True while the number is a guess, so that pages can say so. */
  isGuessed: (): boolean => number === undefined && suggested !== undefined,
  /** Only for a country where one number is certain. Never saved, and never replaces what the member entered. */
  suggest(next: string | undefined): void {
    if (suggested === next) return;
    suggested = next;
    tell();
  },
  load: (): Promise<void> => (loaded ??= load().catch(() => { loaded = undefined; })),
  async set(next: string): Promise<void> {
    if (next) await numbers.put('number', next);
    else await numbers.delete('number');
    number = next || undefined;
    tell();
  },
  subscribe: alerts.subscribe,
};
onCoreEvent((e, remote) => {
  if (remote && e.type === 'store-changed' && e.store === numbers.id) void load().catch(() => undefined);
});

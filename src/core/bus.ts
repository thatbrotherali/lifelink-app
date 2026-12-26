/** Same-origin messages between open LifeLink tabs, plus the same events inside this tab. */
export type CoreEvent =
  | { type: 'vault-lock' }
  | { type: 'vault-changed' }
  | { type: 'store-changed'; store: string }
  | { type: 'sound-interrupted' }
  | { type: 'wiped' };

type Listener = (event: CoreEvent, remote: boolean) => void;
const listeners = new Set<Listener>();
const channel =
  typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('lifelink');

if (channel) {
  channel.onmessage = (m: MessageEvent<CoreEvent>) => {
    for (const l of [...listeners]) l(m.data, true);
  };
  // Node (unit tests) would otherwise be kept alive by the open channel.
  (channel as unknown as { unref?: () => void }).unref?.();
}

export function emit(event: CoreEvent): void {
  for (const l of [...listeners]) l(event, false);
  channel?.postMessage(event);
}

export function onCoreEvent(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

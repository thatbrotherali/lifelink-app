/**
 * Who may make sound. Calls and SOS interrupt everything, and only one member-chosen sound plays at a
 * time. A player that was stopped stays stopped: nothing starts again by itself.
 *
 *   const done = interruptSound('call');  // a call or an SOS begins; call done() when it is over
 *   const release = claimSound(stop);     // music, a video or a recording starts; `stop` is called when it must end
 */
import { alerts } from './alerts';
import { emit, onCoreEvent } from './bus';

export type Interruption = 'call' | 'sos';

const active = new Map<symbol, Interruption>();
const listeners = new Set<() => void>();
let holder: (() => void) | undefined;
const changed = () => {
  for (const l of [...listeners]) l();
};
const stopHolder = () => {
  const stop = holder;
  holder = undefined;
  stop?.();
};

export function interruptSound(reason: Interruption): () => void {
  const id = Symbol(reason);
  active.set(id, reason);
  stopHolder();
  emit({ type: 'sound-interrupted' });
  changed();
  return () => {
    if (active.delete(id)) changed();
  };
}

/** Returns undefined, and starts nothing, while a call or an SOS is going on. */
export function claimSound(stop: () => void): (() => void) | undefined {
  if (active.size > 0) return undefined;
  if (holder !== stop) stopHolder();
  holder = stop;
  return () => {
    if (holder === stop) holder = undefined;
  };
}

/** The reason sound must wait now, if any. An SOS outranks a call. */
export const soundInterruption = (): Interruption | undefined => {
  const reasons = [...active.values()];
  return reasons.includes('sos') ? 'sos' : reasons[0];
};
export function onSoundInterruption(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

// SOS quiet mode: the member may be hiding, so everything stops and stays silent until it is switched off.
let quietOver: (() => void) | undefined;
const followQuiet = () => {
  if (alerts.isQuiet()) quietOver ??= interruptSound('sos');
  else {
    quietOver?.();
    quietOver = undefined;
  }
};
alerts.subscribe(followQuiet);
followQuiet();

// A call in another open LifeLink tab also ends the music here.
onCoreEvent((e, remote) => {
  if (remote && e.type === 'sound-interrupted') stopHolder();
});

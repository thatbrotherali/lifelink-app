import { useSyncExternalStore } from 'react';
import { getStore } from '@/core';
import type { Command, Rule } from './engine/rules';
import { newTown, play, step, type World } from './town';

/** What the member did in the practice town: the commands only. The town is worked out again from them. */
interface Saved { commands: Command[] }
const saved = getStore<Saved>('credits', 'practice');
const KEY = 'town';

let world: World | undefined;
let commands: Command[] = [];
let ready = false;
const listeners = new Set<() => void>();
const tell = () => { snapshot = { world: world ?? (world = newTown()), ready }; listeners.forEach((f) => f()); };
let snapshot: { world: World; ready: boolean } | undefined;

function begin() {
  void saved.get(KEY).then((s) => {
    // Something the member did while this was loading comes first.
    if (s && commands.length === 0) { commands = s.commands; world = play(newTown(), commands); }
  }).catch(() => undefined).finally(() => { ready = true; tell(); });
}
const subscribe = (f: () => void) => { if (listeners.size === 0 && !ready) begin(); listeners.add(f); return () => listeners.delete(f); };
const get = () => (snapshot ??= { world: (world ??= newTown()), ready });
export const usePractice = () => useSyncExternalStore(subscribe, get);

/** Does several things in order. Stops at the first refusal and says which rule it was. */
export function act(...list: Command[]): Rule | undefined {
  let refused: Rule | undefined;
  for (const c of list) {
    const { world: next, result } = step(get().world, c);
    if (!result.ok) { refused = result.rule; break; }
    world = next;
    commands = [...commands, c];
    snapshot = { world, ready };
  }
  tell();
  void saved.put(KEY, { commands }).catch(() => undefined);
  return refused;
}
export function startAgain() {
  commands = [];
  world = newTown();
  tell();
  void saved.delete(KEY).catch(() => undefined);
}

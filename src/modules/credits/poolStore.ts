import { useSyncExternalStore } from 'react';
import { getStore } from '@/core';
import funding from './content/funding.json';
import { emptyPool, poolStep, type Pool, type PoolCommand, type PoolRefusal } from './engine/pool';
import { config } from './town';

export const split = { work: config.resourceSplit.reserve, upkeep: config.resourceSplit.upkeep };
/** One month of what hospital and school staff earn in the town. */
export const PAY = Math.round((funding.staff_town * 100) / 12);
export const SHARE = Math.round((funding.split.share * 100) / funding.population.town / 12);

const saved = getStore<{ commands: PoolCommand[] }>('credits', 'pool');
const FULL: PoolCommand = { do: 'fill', resources: funding.town_total * 100, benefit: funding.benefit_town * 100, staff: funding.staff_town * 100, share: SHARE };
const KEY = 'year2';
let commands: PoolCommand[] = [];
let asked = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());
const play = (list: PoolCommand[]) => list.reduce((p, c) => { const r = poolStep(p, c, split); return 'pool' in r ? r.pool : p; }, emptyPool());
/** The town starts with a full year in the pool and nothing used. */
let pool: Pool = play([FULL]);

const subscribe = (f: () => void) => {
  if (!asked) {
    asked = true;
    void saved.get(KEY).then((s) => { if (s && commands.length === 0) { commands = s.commands; pool = play([FULL, ...commands]); tell(); } }).catch(() => undefined);
  }
  listeners.add(f);
  return () => listeners.delete(f);
};
export const usePool = () => useSyncExternalStore(subscribe, () => pool);
export function poolAct(c: PoolCommand): PoolRefusal | undefined {
  const r = poolStep(pool, c, split);
  if ('refused' in r) return r.refused;
  pool = r.pool;
  commands = [...commands, c];
  tell();
  void saved.put(KEY, { commands }).catch(() => undefined);
  return undefined;
}
export function poolAgain() {
  commands = [];
  pool = play([FULL]);
  tell();
  void saved.delete(KEY).catch(() => undefined);
}

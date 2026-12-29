import { firstBroken, practiceKeys, seal, type Sealed } from './engine/chain';
import { circles, DAY, type Command, type Rule } from './engine/rules';
import { actor, bookFor, cents, FIRST, ME, newTown, SECOND, shiftTimes, START_DAY, step, type World, jobById } from './town';

/** Ways to cheat that the security group listed, tried on a copy of the practice town. Nothing here is saved. */
export const CHEATS = [
  'ghost_shift', 'create_without_work', 'self_confirm', 'same_person_twice', 'too_many_hours', 'late_padding', 'double_spend', 'over_swap', 'circle_trading', 'one_key_only', 'edit_ledger',
] as const;
export type Cheat = (typeof CHEATS)[number];
/** stopped: a rule says no. looked: it goes to a person. shown: it can be done, and everyone can see it. */
export interface Outcome { how: 'stopped' | 'looked' | 'shown' | 'through' | 'unsure'; rule?: Rule | 'look' | 'circle' | 'chain'; entry?: number }

const D = START_DAY;
const at = D * DAY;
const JOB = 'community-cook';
const t = shiftTimes(D, 4);
const HOLDS = jobById(JOB)!.requires.flat();
const book = bookFor('x', ME, JOB, D, 4, at, HOLDS);
const record: Command = { do: 'record', at: t.end + 1, by: actor('worker', ME), shift: 'x', ...t };
const confirm = (who: string): Command => ({ do: 'confirm', at: t.end + 300, by: actor('confirmer', who), shift: 'x' });
const pay: Command = { do: 'pay', at: at + DAY, by: actor('clearinghouse', 'clearinghouse'), second: 'council', shift: 'x' };
const buy = (id: string, who: 'member' | 'shop', from: string, shop: string, amount: number): Command => ({ do: 'spend', at: at + DAY, by: actor(who, from), id, shop, amount: cents(amount) });

function attempt(before: Command[], cheat: Command): { world: World; rule?: Rule } {
  let w = newTown();
  for (const c of before) { const r = step(w, c); if (!r.result.ok) throw new Error(`set-up refused: ${r.result.rule}`); w = r.world; }
  const last = step(w, cheat);
  return last.result.ok ? { world: last.world } : { world: w, rule: last.result.rule };
}
const refused = (before: Command[], cheat: Command): Outcome => {
  const { rule } = attempt(before, cheat);
  return rule ? { how: 'stopped', rule } : { how: 'through' };
};

export async function tryCheat(cheat: Cheat): Promise<Outcome> {
  switch (cheat) {
    case 'ghost_shift': return refused([], record);
    case 'create_without_work': return refused([], pay);
    case 'self_confirm': return refused([book, record], confirm(ME));
    case 'same_person_twice': return refused([book, record, confirm(FIRST)], confirm(FIRST));
    case 'too_many_hours': return refused([], bookFor('x', ME, JOB, D, 14, at, HOLDS));
    case 'late_padding': {
      const longer: Command = { ...record, at: t.end + 200, end: t.end + 180 } as Command;
      const { world, rule } = attempt([book, longer, confirm(FIRST), confirm(SECOND)], pay);
      return rule ? { how: 'stopped', rule } : world.state.shifts.x?.status === 'held' ? { how: 'looked', rule: 'look' } : { how: 'through' };
    }
    case 'double_spend': return refused([book, record, confirm(FIRST), confirm(SECOND), pay, buy('a', 'member', ME, 's1', 170)], buy('b', 'member', ME, 's5', 170));
    case 'over_swap': {
      // A shop that suddenly holds far more than it ever sold. Built by hand, because the wallet limit would not let it happen.
      const w = newTown();
      const rich: World = { ...w, state: { ...w.state, balances: { ...w.state.balances, 'shop:s8/credit': cents(3_000), 'created/credit': (w.state.balances['created/credit'] ?? 0) - cents(3_000) } } };
      const { result } = step(rich, { do: 'swap', at, by: actor('shop', 's8'), amount: cents(3_000) });
      return result.ok && Number(result.entries[0]?.facts?.waiting) > 0 ? { how: 'looked', rule: 'swap_look' } : { how: 'through' };
    }
    case 'circle_trading': {
      const start = [book, record, confirm(FIRST), confirm(SECOND), pay, buy('1', 'member', ME, 's2', 200), buy('2', 'shop', 's2', 's3', 200), buy('3', 'shop', 's3', 's4', 200)];
      const { world, rule } = attempt(start, buy('4', 'shop', 's4', 's2', 200));
      if (rule) return { how: 'stopped', rule };
      return circles(world.state, at + DAY, cents(200)).length ? { how: 'looked', rule: 'circle' } : { how: 'through' };
    }
    case 'one_key_only': return refused([book, record, confirm(FIRST), confirm(SECOND)], { ...pay, second: undefined } as Command);
    case 'edit_ledger': {
      const keys = await practiceKeys();
      const record_: Sealed[] = [];
      for (const e of newTown().entries) record_.push(await seal(record_.at(-1), e, keys));
      const n = record_.findIndex((s) => s.entry.type === 'created');
      const changed = structuredClone(record_);
      changed[n]!.entry.lines[1]!.amount *= 10;
      const entry = await firstBroken(changed, keys);
      return entry === undefined ? { how: 'through' } : { how: 'shown', rule: 'chain', entry };
    }
  }
}

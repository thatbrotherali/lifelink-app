import type { Account, Actor, Cents, Config, Entry, Line, Look, Shift, State } from './types';

export const DAY = 24 * 60;
export const dayOf = (at: number) => Math.floor(at / DAY);

/** Every reason the engine can give for saying no. Each has a plain sentence in strings.ts and a paper that explains it. */
export const RULES = [
  'needs_work', 'needs_confirming', 'not_yourself', 'different_people', 'each_other', 'already_confirmed', 'already_paid', 'too_long', 'too_many_hours',
  'overlaps', 'in_future', 'not_booked', 'same_pair', 'too_many_confirms', 'town_cap', 'cover', 'balance', 'amount', 'swap_look',
  'two_keys', 'stopped', 'wrong_role', 'unknown', 'refund_limit', 'promise',
] as const;
export type Rule = (typeof RULES)[number];

export type Command =
  | { do: 'book'; at: number; by: Actor; id: string; worker: string; job: string; rate: Cents; start: number; end: number; breakMinutes: number }
  | { do: 'unbook'; at: number; by: Actor; shift: string }
  | { do: 'record'; at: number; by: Actor; shift: string; start: number; end: number; breakMinutes: number }
  | { do: 'confirm'; at: number; by: Actor; shift: string }
  | { do: 'check'; at: number; by: Actor; shift: string; ok: boolean }
  | { do: 'pay'; at: number; by: Actor; second?: string; shift: string }
  | { do: 'spend'; at: number; by: Actor; id: string; shop: string; amount: Cents }
  | { do: 'refund'; at: number; by: Actor; spend: string; amount: Cents }
  | { do: 'swap'; at: number; by: Actor; amount: Cents }
  | { do: 'bill'; at: number; by: Actor; body: string; amount: Cents }
  | { do: 'correct'; at: number; by: Actor; shift: string }
  | { do: 'fund'; at: number; by: Actor; amount: Cents }
  | { do: 'resource'; at: number; by: Actor; amount: Cents }
  | { do: 'dispute'; at: number; by: Actor; shift: string }
  | { do: 'settle'; at: number; by: Actor; shift: string; forWorker: boolean }
  | { do: 'stop'; at: number; by: Actor }
  | { do: 'restart'; at: number; by: Actor }
  | { do: 'take'; at: number; by: Actor; amount: Cents };

export type Result = { ok: true; entries: Entry[] } | { ok: false; rule: Rule };
const no = (rule: Rule): Result => ({ ok: false, rule });

export const emptyState = (config: Config, promises: Record<string, Cents> = {}): State => ({
  config, balances: {}, shifts: {}, promises: { ...promises }, spends: {}, swaps: [], stopped: false, count: 0,
});

export const held = (s: State, account: Account, unit: 'credit' | 'cash' = 'credit'): Cents => s.balances[`${account}/${unit}`] ?? 0;
export const created = (s: State): Cents => 0 - held(s, 'created');
export const retired = (s: State): Cents => held(s, 'retired');
/** In people's and shops' hands now. */
export const outstanding = (s: State): Cents => created(s) - retired(s);
/** Pay that is promised for work that is booked or done, and not yet created. The reserve must cover this too. */
export const committed = (s: State): Cents => Object.values(s.shifts).filter((w) => ['booked', 'recorded', 'confirmed', 'held', 'disputed'].includes(w.status)).reduce((n, w) => n + worth(w), 0);
export const cash = (s: State): Cents => held(s, 'reserve', 'cash');
export const promised = (s: State): Cents => Object.values(s.promises).reduce((a, b) => a + b, 0);
const share = (have: Cents, owe: Cents) => (owe > 0 ? have / owe : Infinity);
export const cashCover = (s: State): number => share(cash(s), outstanding(s) + committed(s));
export const fullCover = (s: State): number => share(cash(s) + promised(s), outstanding(s) + committed(s));

export const paidMinutes = (w: Pick<Shift, 'start' | 'end' | 'breakMinutes'>) => w.end - w.start - w.breakMinutes;
export const worth = (w: Pick<Shift, 'start' | 'end' | 'breakMinutes' | 'rate'>): Cents => Math.round((paidMinutes(w) * w.rate) / 60);

const counts = (w: Shift) => !['ended', 'refused', 'corrected'].includes(w.status);
const move = (from: Account, to: Account, amount: Cents, unit: 'credit' | 'cash' = 'credit'): Line[] => [
  { account: from, unit, amount: -amount }, { account: to, unit, amount },
];
/** A credit ends and a dollar leaves the reserve, in one entry, so it can never be both swapped and spent. */
const toCash = (who: Account, amount: Cents): Line[] => [...move(who, 'retired', amount), ...move('reserve', 'outside', amount, 'cash')];
const purse = (by: Actor): Account => (by.role === 'shop' ? `shop:${by.id}` : `person:${by.id}`);
const shiftsOf = (s: State, worker: string) => Object.values(s.shifts).filter((w) => w.worker === worker && counts(w));
const dayStart = (at: number) => dayOf(at) * DAY;
/** Practice time begins on a Monday. */
const weekStart = (at: number) => Math.floor(at / (7 * DAY)) * 7 * DAY;
const minutesIn = (list: Shift[], from: number, length: number) => list.filter((w) => w.start >= from && w.start < from + length).reduce((n, w) => n + paidMinutes(w), 0);
const whole = (n: number) => Number.isSafeInteger(n) && n > 0;

/** Decides, and changes nothing. The same state and command always give the same answer, so anyone can check a decision. */
export function decide(s: State, c: Command): Result {
  const { config: k } = s;
  const one = (entry: Omit<Entry, 'at' | 'by' | 'lines'> & { lines?: Line[] }): Result =>
    ({ ok: true, entries: [{ at: c.at, by: c.by, lines: [], ...entry }] });
  const role = (...roles: Actor['role'][]) => roles.includes(c.by.role);

  switch (c.do) {
    case 'book': {
      if (!role('site')) return no('wrong_role');
      if (s.shifts[c.id]) return no('already_paid');
      if (c.worker === c.by.id) return no('not_yourself');
      const minutes = paidMinutes(c);
      if (!whole(minutes) || c.breakMinutes < 0 || !whole(c.rate)) return no('amount');
      if (s.stopped) return no('stopped');
      const others = shiftsOf(s, c.worker);
      if (others.some((w) => c.start < w.end && w.start < c.end)) return no('overlaps');
      if (minutesIn(others, dayStart(c.start), DAY) + minutes > k.maxHoursDay * 60) return no('too_long');
      if (minutesIn(others, weekStart(c.start), 7 * DAY) + minutes > k.maxHoursWeek * 60) return no('too_many_hours');
      // Refuse at the door, never after the work: the pay must be there before anyone starts.
      const owe = outstanding(s) + committed(s) + worth(c);
      if (owe > k.townCap) return no('town_cap');
      if (cash(s) < owe * k.cashCoverMin || cash(s) + promised(s) < owe * k.fullCoverMin) return no('cover');
      return one({ type: 'booked', ref: c.id, facts: { worker: c.worker, job: c.job, start: c.start, end: c.end, breakMinutes: c.breakMinutes, rate: c.rate } });
    }
    case 'unbook': {
      const w = s.shifts[c.shift];
      if (!w || w.status !== 'booked') return no('unknown');
      if (!role('site') && !(role('worker') && w.worker === c.by.id)) return no('wrong_role');
      return one({ type: 'booking_ended', ref: w.id });
    }
    case 'record': {
      if (!role('worker')) return no('wrong_role');
      const w = s.shifts[c.shift];
      if (!w || w.worker !== c.by.id) return no('not_booked');
      if (w.status !== 'booked') return no('already_paid');
      const minutes = paidMinutes(c);
      if (!whole(minutes) || c.breakMinutes < 0) return no('amount');
      if (c.end > c.at) return no('in_future');
      const others = shiftsOf(s, w.worker).filter((x) => x.id !== w.id);
      if (others.some((x) => c.start < x.end && x.start < c.end)) return no('overlaps');
      // Hours that were worked are owed. When something is unusual a person looks; the system never cuts them.
      const look: Look | undefined = dayOf(c.at) - dayOf(c.end) > k.lateDays ? 'late'
        : minutesIn(others, dayStart(c.start), DAY) + minutes > k.maxHoursDay * 60 ? 'long_day'
          : minutesIn(others, weekStart(c.start), 7 * DAY) + minutes > k.maxHoursWeek * 60 ? 'long_week'
            : minutes > paidMinutes(w) + k.gapMinutes ? 'more_than_booked' : undefined;
      return one({ type: 'work_recorded', ref: w.id, facts: { start: c.start, end: c.end, breakMinutes: c.breakMinutes, ...(look ? { look } : {}) } });
    }
    case 'confirm': {
      if (!role('confirmer')) return no('wrong_role');
      const w = s.shifts[c.shift];
      if (!w || w.status === 'booked') return no('needs_work');
      if (w.status !== 'recorded') return no('already_confirmed');
      if (w.worker === c.by.id) return no('not_yourself');
      if (w.confirmedBy.includes(c.by.id)) return no('different_people');
      const recent = Object.values(s.shifts).filter((x) => x.confirmedAt !== undefined && c.at - x.confirmedAt < k.pairDays * DAY);
      if (recent.some((x) => x.worker === c.by.id && x.confirmedBy.includes(w.worker))) return no('each_other');
      const both = [...w.confirmedBy, c.by.id];
      if (both.length > 1 && recent.filter((x) => x.worker === w.worker && x.id !== w.id && both.every((p) => x.confirmedBy.includes(p))).length >= k.pairLimit) return no('same_pair');
      if (recent.filter((x) => x.confirmedBy.includes(c.by.id) && dayOf(x.confirmedAt!) === dayOf(c.at)).length >= k.confirmsPerDay) return no('too_many_confirms');
      return one({ type: 'confirmed', ref: w.id });
    }
    case 'check': {
      if (!role('checker')) return no('wrong_role');
      const w = s.shifts[c.shift];
      if (!w || w.status !== 'held') return no('unknown');
      if (w.worker === c.by.id || w.confirmedBy.includes(c.by.id)) return no('different_people');
      return one({ type: 'checked', ref: w.id, facts: { ok: c.ok } });
    }
    case 'pay': {
      if (!role('clearinghouse')) return no('wrong_role');
      const w = s.shifts[c.shift];
      if (!w) return no('needs_work');
      if (w.status === 'paid') return no('already_paid');
      if (w.status !== 'confirmed') return no('needs_confirming');
      // Two keys, held by separate organisations, before anything new exists.
      if (!c.second || c.second === c.by.id) return no('two_keys');
      if (w.look && !w.checked) return one({ type: 'held', ref: w.id, facts: { look: w.look } });
      if (s.stopped) return no('stopped');
      const who: Account = `person:${w.worker}`;
      const amount = worth(w);
      // The pay is always created. What does not fit under the wallet limit goes on as cash, in the same entry.
      const over = Math.min(amount, Math.max(0, held(s, who) + amount - k.walletCap), cash(s));
      return one({ type: 'created', ref: w.id, lines: [...move('created', who, amount), ...(over > 0 ? toCash(who, over) : [])], facts: { asCash: over, second: c.second } });
    }
    case 'spend': {
      if (!role('member', 'shop')) return no('wrong_role');
      if (!whole(c.amount) || s.spends[c.id] || (c.by.role === 'shop' && c.by.id === c.shop)) return no('amount');
      const payer = purse(c.by);
      if (held(s, payer) < c.amount) return no('balance');
      return one({ type: 'spent', ref: c.id, lines: move(payer, `shop:${c.shop}`, c.amount), facts: { shop: c.shop } });
    }
    case 'refund': {
      const p = s.spends[c.spend];
      if (!p) return no('unknown');
      if (!role('shop') || p.shop !== c.by.id) return no('wrong_role');
      if (!whole(c.amount) || p.refunded + c.amount > p.amount) return no('refund_limit');
      if (held(s, `shop:${p.shop}`) < c.amount) return no('balance');
      return one({ type: 'refunded', ref: c.spend, lines: move(`shop:${p.shop}`, p.from, c.amount) });
    }
    case 'swap': {
      if (!role('shop', 'member')) return no('wrong_role');
      if (!whole(c.amount)) return no('amount');
      const who = purse(c.by);
      if (held(s, who) < c.amount) return no('balance');
      const today = s.swaps.filter((x) => x.who === who && dayOf(x.at) === dayOf(c.at)).reduce((n, x) => n + x.amount, 0);
      if (today + c.amount > k.swapLook) return no('swap_look');
      if (cash(s) < c.amount) return no('cover');
      return one({ type: 'swapped', lines: toCash(who, c.amount) });
    }
    case 'bill': {
      if (!role('member', 'shop')) return no('wrong_role');
      if (!whole(c.amount)) return no('amount');
      const payer = purse(c.by);
      if (held(s, payer) < c.amount) return no('balance');
      if ((s.promises[c.body] ?? 0) < c.amount) return no('promise');
      return one({ type: 'bill_paid', lines: move(payer, 'retired', c.amount), facts: { body: c.body } });
    }
    case 'correct': {
      if (!role('clearinghouse')) return no('wrong_role');
      const w = s.shifts[c.shift];
      if (!w || w.status !== 'paid') return no('unknown');
      const amount = worth(w);
      // Nobody is taken below nothing. What was already spent is a debt for people to talk about, not for a machine to seize.
      const back = Math.min(amount, held(s, `person:${w.worker}`));
      return one({ type: 'corrected', ref: w.id, lines: back > 0 ? move(`person:${w.worker}`, 'retired', back) : [], facts: { short: amount - back } });
    }
    case 'fund':
      if (!role('treasury')) return no('wrong_role');
      if (!whole(c.amount)) return no('amount');
      return one({ type: 'reserve_in', lines: move('outside', 'reserve', c.amount, 'cash') });
    case 'resource': {
      if (!role('treasury')) return no('wrong_role');
      if (!whole(c.amount)) return no('amount');
      const upkeep = Math.round(c.amount * k.resourceSplit.upkeep);
      const community = Math.round(c.amount * k.resourceSplit.community);
      const rest = c.amount - upkeep - community;
      // Income from common resources never creates a credit. It makes the credits that work created worth holding.
      return one({ type: 'resource_income', lines: move('outside', 'reserve', rest, 'cash'), facts: { total: c.amount, upkeep, community } });
    }
    case 'dispute': {
      const w = s.shifts[c.shift];
      if (!w) return no('unknown');
      if (!role('worker') || w.worker !== c.by.id) return no('wrong_role');
      if (!['recorded', 'refused', 'held'].includes(w.status)) return no('unknown');
      return one({ type: 'dispute_opened', ref: w.id });
    }
    case 'settle': {
      if (!role('checker')) return no('wrong_role');
      const w = s.shifts[c.shift];
      if (!w || w.status !== 'disputed') return no('unknown');
      if (w.worker === c.by.id || w.confirmedBy.includes(c.by.id)) return no('different_people');
      return one({ type: 'dispute_closed', ref: w.id, facts: { forWorker: c.forWorker } });
    }
    case 'stop':
    case 'restart': {
      if (!role('authority')) return no('wrong_role');
      if ((c.do === 'stop') === s.stopped) return no('unknown');
      const second = s.waitingKey?.what === c.do && s.waitingKey.by !== c.by.id;
      return one({ type: c.do === 'stop' ? 'stopped' : 'restarted', facts: { complete: second } });
    }
    case 'take': {
      if (!role('authority')) return no('wrong_role');
      if (!whole(c.amount)) return no('amount');
      const left = cash(s) - c.amount;
      if (left < (outstanding(s) + committed(s)) * k.cashCoverMin) return no('cover');
      const second = s.waitingKey?.what === 'take' && s.waitingKey.amount === c.amount && s.waitingKey.by !== c.by.id;
      return one({ type: 'reserve_out', lines: second ? move('reserve', 'outside', c.amount, 'cash') : [], facts: { complete: second, amount: c.amount } });
    }
  }
}

/** The state after an entry. All balances come from entries and nothing else, so anyone can work them out again. */
export function apply(s: State, e: Entry): State {
  const balances = { ...s.balances };
  for (const l of e.lines) balances[`${l.account}/${l.unit}`] = (balances[`${l.account}/${l.unit}`] ?? 0) + l.amount;
  const n: State = { ...s, balances, count: s.count + 1 };
  const change = (part: Partial<Shift>) => {
    const w = e.ref ? s.shifts[e.ref] : undefined;
    if (w) n.shifts = { ...s.shifts, [w.id]: { ...w, ...part } };
  };
  const f = e.facts ?? {};
  const total = e.lines.filter((l) => l.unit === 'credit' && l.amount > 0).reduce((a, l) => a + l.amount, 0);
  const payer = e.lines.find((l) => l.unit === 'credit' && l.amount < 0)?.account;
  switch (e.type) {
    case 'booked':
      n.shifts = { ...s.shifts, [e.ref!]: {
        id: e.ref!, worker: String(f.worker), job: String(f.job), start: Number(f.start), end: Number(f.end), breakMinutes: Number(f.breakMinutes),
        rate: Number(f.rate), recordedAt: e.at, confirmedBy: [], status: 'booked', checked: false,
      } };
      break;
    case 'booking_ended': change({ status: 'ended' }); break;
    case 'work_recorded':
      change({ start: Number(f.start), end: Number(f.end), breakMinutes: Number(f.breakMinutes), recordedAt: e.at, status: 'recorded', ...(f.look ? { look: f.look as Look } : {}) });
      break;
    case 'confirmed': {
      const by = [...(s.shifts[e.ref!]?.confirmedBy ?? []), e.by.id];
      change({ confirmedBy: by, confirmedAt: e.at, status: by.length >= s.config.confirmsNeeded ? 'confirmed' : 'recorded' });
      break;
    }
    case 'held': change({ status: 'held' }); break;
    case 'checked': change({ checked: true, status: f.ok ? 'confirmed' : 'refused' }); break;
    case 'created': change({ status: 'paid' }); break;
    case 'corrected': change({ status: 'corrected' }); break;
    case 'dispute_opened': change({ status: 'disputed' }); break;
    case 'dispute_closed': change({ checked: true, status: f.forWorker ? 'confirmed' : 'refused' }); break;
    case 'spent': n.spends = { ...s.spends, [e.ref!]: { from: payer!, shop: String(f.shop), amount: total, refunded: 0, at: e.at } }; break;
    case 'refunded': {
      const p = s.spends[e.ref!];
      if (p) n.spends = { ...s.spends, [e.ref!]: { ...p, refunded: p.refunded + total } };
      break;
    }
    case 'swapped': n.swaps = [...s.swaps, { who: payer!, amount: total, at: e.at }]; break;
    case 'bill_paid': n.promises = { ...s.promises, [String(f.body)]: (s.promises[String(f.body)] ?? 0) - total }; break;
    case 'stopped':
    case 'restarted': {
      const what = e.type === 'stopped' ? 'stop' : 'restart';
      if (f.complete) { n.stopped = what === 'stop'; delete n.waitingKey; } else n.waitingKey = { what, by: e.by.id };
      break;
    }
    case 'reserve_out':
      if (f.complete) delete n.waitingKey; else n.waitingKey = { what: 'take', amount: Number(f.amount), by: e.by.id };
      break;
  }
  return n;
}

/** What must be true after every entry. Returns what is wrong, or an empty list. */
export function faults(s: State): string[] {
  const out: string[] = [];
  let credits = 0;
  let money = 0;
  for (const [key, amount] of Object.entries(s.balances)) {
    if (key.endsWith('/credit')) credits += amount; else money += amount;
    if (!Number.isSafeInteger(amount)) out.push(`${key} is not a whole number`);
    if (amount < 0 && !key.startsWith('created/') && !key.startsWith('outside/')) out.push(`${key} is below zero`);
  }
  if (credits !== 0) out.push('credits do not add up');
  if (money !== 0) out.push('cash does not add up');
  return out;
}

/** Credits that come back to the shop they left, through at least three accounts, in seven days. A sign for a person to look at, never proof. */
export function circles(s: State, now: number, least: Cents): string[][] {
  const recent = Object.values(s.spends).filter((p) => now - p.at < 7 * DAY && p.amount - p.refunded >= least);
  const found: string[][] = [];
  const walk = (path: string[]) => {
    for (const p of recent) {
      if (p.from !== `shop:${path.at(-1)}`) continue;
      if (p.shop === path[0] && path.length >= 3) { if (path[0] === [...path].sort()[0]) found.push(path); } else if (!path.includes(p.shop) && path.length < 6) walk([...path, p.shop]);
    }
  };
  for (const start of new Set(recent.map((p) => p.shop))) walk([start]);
  return found;
}

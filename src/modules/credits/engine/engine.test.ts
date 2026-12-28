import { describe, expect, it } from 'vitest';
import { apply, cashCover, circles, created, DAY, decide, due, emptyState, faults, held, outstanding, retired, type Command } from './rules';
import { firstBroken, practiceKeys, seal, type Sealed } from './chain';
import type { Config, Entry, State } from './types';

const config: Config = {
  cashCoverMin: 1, fullCoverMin: 1, walletCap: 100_000, townCap: 80_000_000, swapLook: 200_000, maxHoursDay: 12, maxHoursWeek: 38,
  lateCardHours: 24, lateDays: 7, gapMinutes: 15, pairLimit: 8, pairDays: 28, confirmsPerDay: 20, confirmsNeeded: 2, resourceSplit: { reserve: 0.6, upkeep: 0.2, community: 0.2 },
};
const H = 60;
const by = (role: Entry['by']['role'], id: string) => ({ role, id });
function run(s: State, ...cs: Command[]): State {
  for (const c of cs) {
    const r = decide(s, c);
    if (!r.ok) throw new Error(`${c.do}: ${r.rule}`);
    for (const e of r.entries) s = apply(s, e);
    expect(faults(s)).toEqual([]);
  }
  return s;
}
const rule = (s: State, c: Command) => { const r = decide(s, c); return r.ok ? 'ok' : r.rule; };
const start = () => run(emptyState(config, { council: 100_000 }), { do: 'fund', at: 0, by: by('treasury', 't'), amount: 1_000_000 });
const times = (day = 0, from = 9, to = 17) => ({ start: day * DAY + from * H, end: day * DAY + to * H, breakMinutes: 30 });
const book = (id: string, worker = 'ana', ...when: number[]): Command => ({ do: 'book', at: (when[0] ?? 0) * DAY, by: by('site', 'centre'), id, worker, job: 'aide', rate: 3_000, ...times(...when) });
const record = (id: string, worker = 'ana', ...when: number[]): Command => ({ do: 'record', at: ((when[0] ?? 0) + 1) * DAY - 2 * H, by: by('worker', worker), shift: id, ...times(...when) });
const confirm = (shift: string, who: string, at = DAY - H): Command => ({ do: 'confirm', at, by: by('confirmer', who), shift });
const pay = (shift: string, at = DAY): Command => ({ do: 'pay', at, by: by('clearinghouse', 'clearinghouse'), second: 'council', shift });
const done = (s: State, id: string, worker = 'ana', day = 0) => run(s, book(id, worker, day), record(id, worker, day), confirm(id, 'sue', (day + 1) * DAY - H), confirm(id, 'tom', (day + 1) * DAY - H), pay(id, (day + 1) * DAY));
const paid = () => done(start(), 'a');

describe('the life of a credit', () => {
  it('is created by confirmed work, spent, then retired', () => {
    let s = paid();
    expect(held(s, 'person:ana')).toBe(22_500); // 7.5 paid hours at 30.00
    s = run(s,
      { do: 'spend', at: DAY, by: by('member', 'ana'), id: 'p', shop: 'grocer', amount: 10_000 },
      { do: 'swap', at: DAY, by: by('shop', 'grocer'), amount: 6_000 },
      { do: 'bill', at: DAY, by: by('member', 'ana'), body: 'council', amount: 5_000 });
    expect([created(s), retired(s), outstanding(s)]).toEqual([22_500, 11_000, 11_500]);
    expect(held(s, 'reserve', 'cash')).toBe(994_000);
    expect(s.promises.council).toBe(95_000);
  });
  it('gives a refund once and no more', () => {
    const s = run(paid(), { do: 'spend', at: DAY, by: by('member', 'ana'), id: 'p', shop: 'grocer', amount: 1_000 }, { do: 'refund', at: DAY, by: by('shop', 'grocer'), spend: 'p', amount: 700 });
    expect(rule(s, { do: 'refund', at: DAY, by: by('shop', 'grocer'), spend: 'p', amount: 301 })).toBe('refund_limit');
  });
  it('takes back a wrong payment without taking anyone below nothing', () => {
    const s = run(paid(), { do: 'spend', at: DAY, by: by('member', 'ana'), id: 'p', shop: 'grocer', amount: 20_000 }, { do: 'correct', at: DAY, by: by('clearinghouse', 'clearinghouse'), second: 'integrity', shift: 'a' });
    expect(held(s, 'person:ana')).toBe(0);
    expect(rule(s, pay('a'))).toBe('needs_confirming');
  });
  it('adds resource income to the reserve and creates no credit', () => {
    const s = run(start(), { do: 'resource', at: 0, by: by('treasury', 't'), amount: 10_001 });
    expect(held(s, 'reserve', 'cash')).toBe(1_000_000 + 6_001);
    expect(created(s)).toBe(0);
  });
});

describe('what it refuses', () => {
  it('creating without confirmed work', () => {
    expect(rule(start(), pay('nothing'))).toBe('needs_work');
    expect(rule(run(start(), book('a')), pay('a'))).toBe('needs_confirming');
    expect(rule(run(start(), book('a')), confirm('a', 'sue'))).toBe('needs_work');
    expect(rule(run(start(), book('a'), record('a'), confirm('a', 'sue')), pay('a'))).toBe('needs_confirming');
    expect(rule(paid(), pay('a'))).toBe('already_paid');
    expect(rule(start(), record('a'))).toBe('not_booked');
  });
  it('confirming yourself, each other, or the same person twice', () => {
    const s = run(start(), book('a'), record('a'), confirm('a', 'sue'));
    expect(rule(s, confirm('a', 'ana'))).toBe('not_yourself');
    expect(rule(s, confirm('a', 'sue'))).toBe('different_people');
    expect(rule(run(paid(), book('b', 'sue', 1), record('b', 'sue', 1)), confirm('b', 'ana', 2 * DAY - H))).toBe('each_other');
    expect(rule(start(), book('a', 'centre'))).toBe('not_yourself');
  });
  it('the same two people signing for the same worker a ninth time', () => {
    let s = start();
    for (const d of [0, 1, 2, 3, 7, 8, 9, 10]) s = done(s, `d${d}`, 'ana', d);
    s = run(s, book('n', 'ana', 14), record('n', 'ana', 14), confirm('n', 'sue', 15 * DAY - H));
    expect(rule(s, confirm('n', 'tom', 15 * DAY - H))).toBe('same_pair');
    expect(rule(s, confirm('n', 'kai', 15 * DAY - H))).toBe('ok');
  });
  it('booking too much, twice at once, or without the money', () => {
    const s = run(start(), book('a'));
    expect(rule(s, book('b', 'ana', 0, 16, 18))).toBe('overlaps');
    expect(rule(start(), book('b', 'ana', 0, 6, 19))).toBe('too_long');
    let w = start();
    for (const d of [0, 1, 2, 3, 4]) w = run(w, book(`d${d}`, 'ana', d));
    expect(rule(w, book('d5', 'ana', 5))).toBe('too_many_hours');
    expect(rule(w, book('d7', 'ana', 7))).toBe('ok');
    const poor = run(emptyState(config), { do: 'fund', at: 0, by: by('treasury', 't'), amount: 44_999 }, book('a'));
    expect(rule(poor, book('b', 'ben'))).toBe('cover');
    expect(rule(run(poor, { do: 'unbook', at: 0, by: by('worker', 'ana'), shift: 'a' }), book('b', 'ben'))).toBe('ok');
  });
  it('spending twice, or what is not there, or swapping a lot without a look', () => {
    const s = run(paid(), { do: 'spend', at: DAY, by: by('member', 'ana'), id: 'p', shop: 'grocer', amount: 22_500 });
    expect(rule(s, { do: 'spend', at: DAY, by: by('member', 'ana'), id: 'q', shop: 'cafe', amount: 1 })).toBe('balance');
    const low: State = { ...s, config: { ...config, swapLook: 10_000 } };
    const some = run(low, { do: 'swap', at: DAY, by: by('shop', 'grocer'), amount: 10_001 });
    expect(held(some, 'shop:grocer')).toBe(22_500 - 10_000);
    expect(rule(some, { do: 'swap', at: DAY, by: by('shop', 'grocer'), amount: 1 })).toBe('swap_look');
  });
  it('one key alone starting again or taking from the reserve, while any one can stop', () => {
    let s = run(start(), { do: 'stop', at: 0, by: by('authority', 'integrity') });
    expect(s.stopped).toBe(true);
    s = run(s, { do: 'restart', at: 0, by: by('authority', 'council') }, { do: 'restart', at: 0, by: by('authority', 'council') });
    expect(s.stopped).toBe(true);
    expect(run(s, { do: 'restart', at: 0, by: by('authority', 'integrity') }).stopped).toBe(false);
    expect(rule(start(), { do: 'stop', at: 0, by: by('authority', 'x') })).toBe('wrong_role');
    const take = (who: string, amount: number, at = 0): Command => ({ do: 'take', at, by: by('authority', who), amount });
    s = run(start(), take('x', 5_000), take('x', 5_000), take('y', 6_000));
    expect(held(s, 'reserve', 'cash')).toBe(1_000_000);
    expect(held(run(s, take('x', 6_000)), 'reserve', 'cash')).toBe(994_000);
    expect(rule(paid(), take('x', 977_501, DAY))).toBe('cover');
  });
  it('the wrong role', () => {
    expect(rule(start(), { do: 'fund', at: 0, by: by('worker', 'ana'), amount: 1 })).toBe('wrong_role');
    expect(rule(paid(), { do: 'pay', at: DAY, by: by('authority', 'x'), shift: 'a' })).toBe('wrong_role');
  });
});

it('creates nothing with one key', () => {
  const s = run(start(), book('a'), record('a'), confirm('a', 'sue'), confirm('a', 'tom'));
  for (const second of [undefined, 'clearinghouse', 'ana', 'sue', 'anyone']) expect(rule(s, { do: 'pay', at: DAY, by: by('clearinghouse', 'clearinghouse'), second, shift: 'a' } as Command)).toBe('two_keys');
});

describe('what it never does to people', () => {
  it('cuts no hours: something unusual waits for a person, who can say yes', () => {
    let s = run(start(), book('a'), record('a', 'ana', 0, 6, 20), confirm('a', 'sue'), confirm('a', 'tom'), pay('a'));
    expect(s.shifts.a!.status).toBe('held');
    expect(rule(s, { do: 'check', at: DAY, by: by('checker', 'sue'), shift: 'a', ok: true })).toBe('different_people');
    s = run(s, { do: 'check', at: DAY, by: by('checker', 'jo'), shift: 'a', ok: true }, pay('a'));
    expect(created(s)).toBe(13.5 * 3_000);
  });
  it('takes a late entry, with a look', () => {
    const s = run(start(), book('a'), { ...record('a'), at: 9 * DAY } as Command);
    expect(s.shifts.a!.look).toBe('late');
  });
  it('pays what is over the wallet limit in cash', () => {
    let s = start();
    for (const d of [0, 1, 2, 3, 4]) s = done(s, `d${d}`, 'ana', d);
    expect(held(s, 'person:ana')).toBe(100_000);
    expect(held(s, 'outside', 'cash')).toBe(-1_000_000 + 12_500);
  });
});

describe('what the reviewer found', () => {
  const settle = (one: string, two: string | undefined, forWorker = true): Command => ({ do: 'settle', at: DAY, by: by('checker', one), second: two, shift: 'a', forWorker } as Command);
  const argued = () => run(start(), book('a'), record('a'), { do: 'dispute', at: DAY, by: by('worker', 'ana'), shift: 'a' });
  it('a dispute needs two people with no part in it, and they are the two confirmations', () => {
    expect(rule(argued(), settle('jo', undefined))).toBe('different_people');
    expect(rule(argued(), settle('jo', 'ana'))).toBe('different_people');
    expect(rule(argued(), settle('jo', 'centre'))).toBe('different_people');
    const s = run(argued(), settle('jo', 'kai'), pay('a'));
    expect(s.shifts.a!.confirmedBy).toEqual(['jo', 'kai']);
    expect(created(s)).toBe(22_500);
  });
  it('a site cannot cancel a shift that has begun, or confirm its own booking', () => {
    const s = run(start(), book('a'));
    expect(rule(s, { do: 'unbook', at: 9 * H, by: by('site', 'centre'), shift: 'a' })).toBe('started');
    expect(rule(run(s, record('a')), confirm('a', 'centre'))).toBe('different_people');
  });
  it('a correction needs two keys, can be appealed, and gives back only what was taken', () => {
    const wrong = (second?: string): Command => ({ do: 'correct', at: DAY, by: by('clearinghouse', 'clearinghouse'), second, shift: 'a' } as Command);
    expect(rule(paid(), wrong())).toBe('two_keys');
    const s = run(paid(), { do: 'spend', at: DAY, by: by('member', 'ana'), id: 'p', shop: 'grocer', amount: 20_000 }, wrong('integrity'),
      { do: 'dispute', at: DAY, by: by('worker', 'ana'), shift: 'a' }, settle('jo', 'kai'), pay('a'));
    expect(held(s, 'person:ana')).toBe(2_500);
    expect(rule(s, pay('a'))).toBe('already_paid');
  });
  it('pays in dollars for work that was done when new credits are stopped', () => {
    const backup: Command = { do: 'backup', at: DAY, by: by('clearinghouse', 'clearinghouse'), second: 'council', shift: 'a' };
    let s = run(start(), book('a'), record('a'), confirm('a', 'sue'), confirm('a', 'tom'));
    expect(rule(s, backup)).toBe('unknown');
    s = run(s, { do: 'stop', at: DAY, by: by('authority', 'council') });
    expect(rule(s, pay('a'))).toBe('stopped');
    s = run(s, backup);
    expect(created(s)).toBe(0);
    expect(held(s, 'reserve', 'cash')).toBe(1_000_000 - 22_500);
    expect(rule(s, backup)).toBe('needs_confirming');
  });
  it('time only moves forward', () => {
    expect(rule(paid(), { do: 'swap', at: DAY - 1, by: by('member', 'ana'), amount: 1 })).toBe('time');
    expect(rule(paid(), { do: 'swap', at: NaN, by: by('member', 'ana'), amount: 1 })).toBe('time');
    expect(rule(start(), { ...book('a'), at: 9 * DAY } as Command)).toBe('booked_late');
    expect(run(start(), { ...book('a'), at: 12 * H } as Command).shifts.a!.look).toBe('no_job_card');
  });
  it('two long shifts cannot meet at midnight', () => {
    const s = run(start(), book('a', 'ana', 0, 13, 24));
    expect(rule(s, book('b', 'ana', 1, 0, 8))).toBe('too_long');
    expect(rule(s, book('b', 'ana', 1, 13, 24))).toBe('ok');
  });
  it('someone\'s twenty a day are counted on the day they gave them', () => {
    const k = { ...config, confirmsPerDay: 1 };
    let s = run({ ...start(), config: k }, book('a'), book('b', 'ben'), record('a'), record('b', 'ben'), confirm('a', 'sue'));
    expect(rule(s, confirm('b', 'sue'))).toBe('too_many_confirms');
    s = run(s, confirm('a', 'tom', DAY + H));
    expect(rule(s, confirm('b', 'sue', DAY + H))).toBe('ok');
  });
  it('a shop never holds more than the limit, and nothing is lost', () => {
    let s = start();
    for (const d of [0, 1, 2, 3]) s = done(s, `d${d}`, 'ana', d);
    s = done(s, 'e', 'ben', 0 + 4);
    s = run(s, { do: 'spend', at: 5 * DAY, by: by('member', 'ana'), id: 'p', shop: 'x', amount: 90_000 }, { do: 'spend', at: 5 * DAY, by: by('member', 'ben'), id: 'q', shop: 'x', amount: 22_500 });
    expect(held(s, 'shop:x')).toBe(100_000);
    expect(s.spends.q!.amount).toBe(22_500);
    expect(held(s, 'reserve', 'cash')).toBe(1_000_000 - 12_500);
  });
  it('odd names of public bodies are not promises', () => {
    expect(rule(paid(), { do: 'bill', at: DAY, by: by('member', 'ana'), body: 'toString', amount: 1 })).toBe('promise');
  });
});

it('points at credits going in a circle between shops', () => {
  let s = done(start(), 'a');
  const buy = (id: string, from: Entry['by'], shop: string): Command => ({ do: 'spend', at: DAY, by: from, id, shop, amount: 20_000 });
  s = run(s, buy('1', by('member', 'ana'), 'x'), buy('2', by('shop', 'x'), 'y'), buy('3', by('shop', 'y'), 'z'));
  expect(circles(s, DAY, 20_000)).toEqual([]);
  s = run(s, buy('4', by('shop', 'z'), 'x'));
  expect(circles(s, DAY, 20_000)).toEqual([['x', 'y', 'z']]);
});

it('always adds up, whatever people try, in 20,000 random attempts', () => {
  let seed = 7;
  const r = (n: number) => { seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648; return Math.floor((seed / 2_147_483_648) * n); };
  let s = start();
  let done = 0;
  let madeFor = 0;
  const people = ['ana', 'ben', 'cy', 'dee', 'eve'];
  for (let i = 0; i < 20_000; i++) {
    const at = i * 20 + 1_000;
    const who = people[r(5)]!;
    const ids = Object.keys(s.shifts);
    const shift = ids[Math.max(0, ids.length - 1 - r(4))] ?? 'none';
    // Half the time a shift that is ready for the step, otherwise any recent one.
    const ready = (status: string) => (r(2) && Object.values(s.shifts).findLast((w) => w.status === status && w.end <= at)?.id) || shift;
    const toRecord = ready('booked');
    const toConfirm = ready('recorded');
    const toPay = ready('confirmed');
    const amount = r(9_000) - 10;
    const c = ([
      { do: 'book', at, by: by('site', 'centre'), id: `s${i}`, worker: who, job: 'aide', rate: 2_500 + r(3_000), start: at + 5 - r(200), end: at + r(400), breakMinutes: r(40) },
{ do: 'record', at, by: by('worker', s.shifts[toRecord]?.worker ?? who), shift: toRecord, start: (s.shifts[toRecord]?.start ?? 0) - r(30), end: (s.shifts[toRecord]?.end ?? 0) + r(30), breakMinutes: r(40) },
      { do: 'fund', at, by: by('treasury', 't'), amount: 5_000 }, { do: 'dispute', at, by: by('worker', s.shifts[shift]?.worker ?? who), shift }, { do: 'settle', at, by: by('checker', 'jo'), second: 'kai', shift, forWorker: r(2) > 0 },
      { do: 'check', at, by: by('checker', 'jo'), shift, ok: r(3) > 0 },
      { do: 'confirm', at, by: by('confirmer', ['sue', 'tom', 'kai', 'lee', 'ana', 'moe'][r(6)]!), shift: toConfirm }, { do: 'confirm', at, by: by('confirmer', ['sue', 'tom', 'kai', 'lee', 'ana', 'moe'][r(6)]!), shift: toConfirm },
      { do: 'pay', at, by: by('clearinghouse', 'clearinghouse'), second: 'council', shift: toPay }, { do: 'spend', at, by: by('member', who), id: `p${i}`, shop: 'grocer', amount },
      { do: 'swap', at, by: by('shop', 'grocer'), amount }, { do: 'bill', at, by: by('member', who), body: 'council', amount },
      { do: 'refund', at, by: by('shop', 'grocer'), spend: Object.keys(s.spends).at(-1) ?? 'none', amount }, { do: 'correct', at, by: by('clearinghouse', 'clearinghouse'), second: 'integrity', shift },
    ] as Command[])[r(14)]!;
    const d = decide(s, c);
    if (!d.ok) continue;
    done++;
    if (c.do === 'pay' && d.entries[0]!.type === 'created') madeFor += due(s.shifts[c.shift]!);
    for (const e of d.entries) s = apply(s, e);
    const wrong = faults(s);
    if (wrong.length) throw new Error(`${c.do}: ${wrong.join()}`);
    if (c.do === 'book') expect(cashCover(s)).toBeGreaterThanOrEqual(1);
  }
  expect(done).toBeGreaterThan(2_000);
  expect(Object.values(s.shifts).filter((w) => w.status === 'paid').length).toBeGreaterThan(100);
  expect(created(s)).toBeGreaterThan(0);
  // Every credit ever created belongs to a shift that two people confirmed.
  expect(created(s)).toBe(madeFor);
  expect(Object.values(s.shifts).filter((w) => w.status === 'paid').every((w) => new Set(w.confirmedBy).size >= 2 && !w.confirmedBy.includes(w.worker))).toBe(true);
});

it('shows any change to the record', async () => {
  const keys = await practiceKeys();
  const record_: Sealed[] = [];
  let s = start();
  for (const c of [book('a'), record('a'), confirm('a', 'sue'), confirm('a', 'tom'), pay('a')]) {
    const d = decide(s, c);
    if (!d.ok) throw new Error(d.rule);
    for (const e of d.entries) { s = apply(s, e); record_.push(await seal(record_.at(-1), e, keys)); }
  }
  expect(await firstBroken(record_, keys)).toBeUndefined();
  const changed = structuredClone(record_);
  changed[4]!.entry.lines[1]!.amount = 999_999;
  expect(await firstBroken(changed, keys)).toBe(5);
  expect(await firstBroken(record_.toSpliced(1, 1), keys)).toBe(2);
  // Someone who redoes every fingerprint still cannot sign for the clearinghouse.
  const forged = await seal(record_[3], { ...record_[4]!.entry, lines: [] }, await practiceKeys());
  expect(await firstBroken([...record_.slice(0, 4), forged], keys)).toBe(5);
});

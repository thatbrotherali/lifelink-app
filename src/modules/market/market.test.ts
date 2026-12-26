import { beforeEach, describe, expect, it } from 'vitest';
import { useModuleInTests } from '@/test';
import market from './index';
import { interestText } from './interest';
import { addsUp, balance, refusal, totals, type Move } from './ledger';
import { confirmShift, declineShift, finishShift, give, moves, passOn, pledges, postPledge, postShift, redeemPledge, retire, shifts, start, takeShift } from './trial';

useModuleInTests(market);
const all = async () => (await moves.list()).map((e) => e.value);
const at = '2026-12-26T00:00:00.000Z';
const earn = async (id: string) => { await takeShift(id); await finishShift(id); return confirmShift(id); };

describe('ledger rules', () => {
  const issued: Move = { kind: 'issue', to: 'me', amount: 20, ref: 'a', at };
  it('lets only confirmed work create credits', () => {
    expect(refusal([], issued)).toBeUndefined();
    expect(refusal([], { ...issued, ref: undefined })).toBe('route');
    expect(refusal([], { ...issued, to: 'business:bakery' })).toBe('route');
    expect(refusal([], { ...issued, amount: 81 })).toBe('amount');
    expect(refusal([issued], issued)).toBe('duplicate');
  });
  it('has no debt, fractions or negative amounts', () => {
    const use: Move = { kind: 'use', from: 'me', to: 'business:bakery', amount: 21, ref: 'p', at };
    expect(refusal([issued], use)).toBe('balance');
    expect(refusal([issued], { ...use, amount: 20 })).toBeUndefined();
    for (const amount of [0, -5, 1.5, NaN, Infinity]) expect(refusal([issued], { ...use, amount })).toBe('amount');
  });
  it('does not let credits be paid to a member by a business', () => {
    expect(refusal([issued], { kind: 'pass', from: 'business:bakery', to: 'me', amount: 1, at })).toBe('route');
  });
});

describe('the trial', () => {
  beforeEach(start);
  it('goes the whole way round and always adds up', async () => {
    expect(await confirmShift('a-plant')).toEqual({ ok: false, reason: 'gone' });
    expect((await earn('a-plant')).ok).toBe(true);
    expect((await earn('c-drive')).ok).toBe(true);
    expect(balance(await all(), 'me')).toBe(50);
    expect((await redeemPledge('a-bread', 'me')).ok).toBe(true);
    expect((await give('garden', 15)).ok).toBe(true);
    expect((await redeemPledge('b-drill', 'program:garden')).ok).toBe(true);
    expect((await passOn('bakery', 'meals')).ok).toBe(true);
    expect((await retire('tools')).ok).toBe(true);
    expect((await pledges.get('a-bread'))?.left).toBe(19);
    const t = totals(await all());
    expect(t).toEqual({ issued: 50, used: 15, given: 20, retired: 10, held: 40, hours: 5 });
    expect(addsUp(t)).toBe(true);
  });
  it('does not pay twice for a double tap, or let the same credits be used twice', async () => {
    await takeShift('b-teach');
    await finishShift('b-teach');
    expect((await Promise.all([confirmShift('b-teach'), confirmShift('b-teach')])).filter((o) => o.ok)).toHaveLength(1);
    expect(balance(await all(), 'me')).toBe(10);
    expect((await Promise.all([redeemPledge('b-drill', 'me'), redeemPledge('b-drill', 'me')])).filter((o) => o.ok)).toHaveLength(1);
    expect(balance(await all(), 'me')).toBe(0);
  });
  it('gives nothing when the program says the work was not finished', async () => {
    await takeShift('a-plant');
    await finishShift('a-plant');
    await declineShift('a-plant');
    expect((await shifts.get('a-plant'))?.state).toBe('taken');
    expect(await all()).toEqual([]);
  });
  it('stops when a pledge runs out, and refuses impossible ones', async () => {
    await earn('a-plant');
    await postPledge('bakery', 'One pie', 1, 1);
    const id = (await pledges.list()).find((e) => e.value.title === 'One pie')!.key;
    expect((await redeemPledge(id, 'me')).ok).toBe(true);
    expect(await redeemPledge(id, 'me')).toEqual({ ok: false, reason: 'gone' });
    expect((await postPledge('bakery', 'Free', 0, 1)).ok).toBe(false);
    expect((await postShift('garden', 'Too long', 9)).ok).toBe(false);
    expect((await retire('cinema')).ok).toBe(false);
  });
});

it('writes an expression of interest with only what was typed', () => {
  const text = interestText((k) => k, { kind: 'business', name: 'Corner Shop', ways: ['goods'], offer: 'Bread', contact: '' });
  expect(text).toContain('Corner Shop');
  expect(text).toContain('Bread');
  expect(text).not.toContain('market.join.contact');
});

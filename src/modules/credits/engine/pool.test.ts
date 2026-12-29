import { expect, it } from 'vitest';
import funding from '../../../../docs/civic-credits/data/funding.json';
import { billed, billFor } from './bill';
import { cover, emptyPool, freeInPool, inPool, inWallets, poolAddsUp, poolStep, year, type Pool, type PoolCommand } from './pool';

const split = { work: 0.6, upkeep: 0.2 };
const run = (p: Pool, ...cs: PoolCommand[]) => cs.reduce((x, c) => { const r = poolStep(x, c, split); if ('refused' in r) throw new Error(`${c.do}: ${r.refused}`); expect(poolAddsUp(r.pool)).toBe(true); return r.pool; }, p);
const refusal = (p: Pool, c: PoolCommand) => { const r = poolStep(p, c, split); return 'refused' in r ? r.refused : 'ok'; };
const fill: PoolCommand = { do: 'fill', resources: funding.town_total * 100, benefit: funding.benefit_town * 100, staff: funding.staff_town * 100, share: 3_763 };
const cook = billFor(4_115, 4);
const tiny = { now: 60, later: 20, support: 20 };
const full = () => run(emptyPool(), fill);

it('follows the worked month in paper T8 to the cent', () => {
  const p = run(full(), { do: 'take' }, { do: 'work', bill: cook }, { do: 'buy', amount: 8_500 }, { do: 'shop_bill' }, { do: 'bill', amount: 6_000 });
  expect(p.wallets).toEqual({ you: 5_723, later: 5_936, support: 9_116, shop: 0, staff: 0 });
  expect(p.created - inPool(p)).toBe(3_763 + 31_512 - 14_500);
});
it('keeps the three sources apart: pay for staff, benefit for the town, common income split', () => {
  const p = full();
  expect([p.parts.staff, p.parts.community]).toEqual([funding.staff_town * 100, funding.benefit_town * 100]);
  expect(p.parts.work + p.parts.upkeep + p.parts.share).toBe(funding.town_total * 100);
  expect(freeInPool(p)).toBe(p.created - p.parts.staff);
  // Pay that is owed can never be used for anything else.
  const spent = run(p, { do: 'project', amount: p.parts.community });
  expect(refusal(spent, { do: 'project', amount: 1 })).toBe('pool_low');
  expect(spent.parts.staff).toBe(p.parts.staff);
  const paid = run(p, { do: 'pay_staff', amount: p.parts.staff });
  expect(paid.wallets.staff).toBe(funding.staff_town * 100);
  expect(freeInPool(paid)).toBe(freeInPool(p));
  expect(refusal(paid, { do: 'pay_staff', amount: 1 })).toBe('staff_paid');
});
it('creates nothing after the pool is full', () => {
  const p = full();
  for (const c of [{ do: 'take' }, { do: 'work', bill: tiny }, { do: 'care', bill: tiny }, { do: 'month', share: 3_763 }, { do: 'pay_staff', amount: 5 }, { do: 'project', amount: 5 }] as PoolCommand[]) expect(run(p, c).created).toBe(p.created);
  expect(refusal(emptyPool(), { do: 'work', bill: tiny })).toBe('pool_low');
  expect(refusal(emptyPool(), { do: 'take' })).toBe('no_offer');
  expect(refusal(run(p, { do: 'take' }), { do: 'take' })).toBe('no_offer');
  expect(refusal(p, { do: 'bill', amount: 1 })).toBe('wallet_low');
  expect(refusal(p, { do: 'month', share: NaN })).toBe('amount');
  expect(refusal(emptyPool(), { ...fill, benefit: NaN } as PoolCommand)).toBe('amount');
  const months = Array.from({ length: 11 }, () => ({ do: 'month', share: 3_763 }) as PoolCommand);
  expect(refusal(run(p, ...months), { do: 'month', share: 3_763 })).toBe('year_over');
});
it('keeps a share that is left or given, for extra care', () => {
  const left = run(full(), { do: 'leave' });
  expect([left.parts.extra, left.left, inPool(left)]).toEqual([3_763, 3_763, left.created]);
  expect(run(left, { do: 'month', share: 3_763 }, { do: 'give' }).parts.extra).toBe(7_526);
});
it('gives the same broad figures as the script behind papers T7 and T9', () => {
  const f = funding;
  expect(f.income.reduce((n, x) => n + x.town, 0)).toBe(f.town_total);
  const y = year({ total: f.town_total, staff: f.staff_town, benefit: f.benefit_town, people: f.population.town, split, leaveRate: f.leaving.left_rate, giverRate: f.leaving.giver_rate, giftShare: f.leaving.gift_share, rate: f.rate, careRate: f.care_rate, publicBills: f.use_total });
  expect([y.work, y.share, y.hours, y.over]).toEqual([f.split.work, f.split.share, f.work_hours, f.gap_all]);
  expect(Math.abs(y.left - f.leaving.left)).toBeLessThan(2);
  expect(Math.abs(y.given - f.leaving.given)).toBeLessThan(100);
});
it('swaps for anyone at one for one, and never pays a dollar that is not there', () => {
  const p = run(full(), { do: 'take' }, { do: 'work', bill: cook }, { do: 'buy', amount: 8_500 }, { do: 'shop_pays', amount: 3_750 });
  expect(p.wallets).toEqual({ you: 15_473, later: 5_936, support: 9_116, shop: 4_750, staff: 0 });
  expect(refusal(p, { do: 'shop_pays', amount: 4_751 })).toBe('shop_low');
  const s = run(p, { do: 'swap', who: 'you' }, { do: 'swap', who: 'shop' });
  expect([p.dollars - s.dollars, s.ended, inWallets(s)]).toEqual([20_223, 20_223, 5_936 + 9_116]);
  expect(refusal(s, { do: 'swap', who: 'you' })).toBe('nothing');
  expect(refusal({ ...p, dollars: 100 }, { do: 'swap', who: 'you' })).toBe('no_dollars');
});
it('is almost fully covered when both kinds of dollar are kept, and a little over half with wages alone', () => {
  const p = full();
  expect(cover(p)).toBeCloseTo(0.975, 3);
  expect((funding.staff_town * 100) / p.created).toBeCloseTo(0.568, 3);
});
it('shares out the whole price of an hour, with nothing left over (author-8)', () => {
  const b = funding.bill;
  expect(Math.round((b.pay + b.later + b.support + b.profit + b.rounding) * 100)).toBe(7_960);
  expect(billFor(4_158)).toEqual({ now: 4_158, later: 1_500, support: 2_302 });
  expect(billed(cook)).toBe(31_512);
  const p = run(full(), { do: 'work', bill: cook });
  expect(full().parts.work - p.parts.work).toBe(billed(cook));
  expect(p.last.at(-1)).toEqual({ kind: 'worked', amount: 31_512, bill: cook });
  expect(refusal(full(), { do: 'work', bill: { ...cook, support: NaN } })).toBe('amount');
});
it('thanks a forerunner once, keeps their dollars first, and never takes the mark away', () => {
  const join: PoolCommand = { do: 'join', amount: 5_000 };
  expect(refusal(full(), join)).toBe('no_work');
  expect(refusal(full(), { do: 'roll', on: true })).toBe('not_joined');
  const before = run(full(), { do: 'work', bill: cook });
  const p = run(before, join);
  expect([p.created, p.parts.community, p.wallets.you]).toEqual([before.created, before.parts.community - 5_000, before.wallets.you! + 5_000]);
  expect(refusal(p, join)).toBe('joined_already');
  expect(run(p, { do: 'roll', on: true }).named).toBe(true);
  expect(run(p, { do: 'roll', on: true }, { do: 'roll', on: false }).named).toBe(false);
  expect(run(p, { do: 'swap', who: 'you' }).forerunner).toBe(true);
  // With few dollars left, the shop's swap must wait and the forerunner's goes through.
  const b = run(p, { do: 'buy', amount: 8_500 });
  const few = { ...b, dollars: b.wallets.you! + b.wallets.later! + 100 };
  expect(refusal(few, { do: 'swap', who: 'shop' })).toBe('no_dollars');
  expect(refusal(few, { do: 'swap', who: 'you' })).toBe('ok');
});

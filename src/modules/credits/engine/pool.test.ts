import { expect, it } from 'vitest';
import funding from '../../../../docs/civic-credits/data/funding.json';
import { cover, emptyPool, freeInPool, inPool, inWallets, poolAddsUp, poolStep, year, type Pool, type PoolCommand } from './pool';

const split = { work: 0.6, upkeep: 0.2 };
const run = (p: Pool, ...cs: PoolCommand[]) => cs.reduce((x, c) => { const r = poolStep(x, c, split); if ('refused' in r) throw new Error(`${c.do}: ${r.refused}`); expect(poolAddsUp(r.pool)).toBe(true); return r.pool; }, p);
const refusal = (p: Pool, c: PoolCommand) => { const r = poolStep(p, c, split); return 'refused' in r ? r.refused : 'ok'; };
const fill: PoolCommand = { do: 'fill', resources: funding.town_total * 100, benefit: funding.benefit_town * 100, staff: funding.staff_town * 100, share: 3_763 };
const full = () => run(emptyPool(), fill);

it('follows the worked month in paper T8 to the cent', () => {
  const p = run(full(), { do: 'take' }, { do: 'work', amount: 20_580 }, { do: 'buy', amount: 8_500 }, { do: 'shop_bill' }, { do: 'bill', amount: 6_000 });
  expect(p.wallets).toEqual({ you: 9_843, shop: 0, staff: 0 });
  expect(p.created - inPool(p)).toBe(24_343 - 14_500);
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
  for (const c of [{ do: 'take' }, { do: 'work', amount: 100 }, { do: 'care', amount: 100 }, { do: 'month', share: 3_763 }, { do: 'pay_staff', amount: 5 }, { do: 'project', amount: 5 }] as PoolCommand[]) expect(run(p, c).created).toBe(p.created);
  expect(refusal(emptyPool(), { do: 'work', amount: 1 })).toBe('pool_low');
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
  const y = year({ total: f.town_total, staff: f.staff_town, benefit: f.benefit_town, people: f.population.town, split, leaveRate: f.leaving.left_rate, giverRate: f.leaving.giver_rate, giftShare: f.leaving.gift_share, rate: f.rate, careRate: 52, publicBills: f.use_total });
  expect([y.work, y.share, y.hours, y.over]).toEqual([f.split.work, f.split.share, f.work_hours, f.gap_all]);
  expect(Math.abs(y.left - f.leaving.left)).toBeLessThan(2);
  expect(Math.abs(y.given - f.leaving.given)).toBeLessThan(100);
});
it('swaps for anyone at one for one, and never pays a dollar that is not there', () => {
  const p = run(full(), { do: 'take' }, { do: 'work', amount: 20_580 }, { do: 'buy', amount: 8_500 }, { do: 'shop_pays', amount: 4_690 });
  expect(p.wallets).toEqual({ you: 20_533, shop: 3_810, staff: 0 });
  expect(refusal(p, { do: 'shop_pays', amount: 3_811 })).toBe('shop_low');
  const s = run(p, { do: 'swap', who: 'you' }, { do: 'swap', who: 'shop' });
  expect([p.dollars - s.dollars, s.ended, inWallets(s)]).toEqual([24_343, 24_343, 0]);
  expect(refusal(s, { do: 'swap', who: 'you' })).toBe('nothing');
  expect(refusal({ ...p, dollars: 100 }, { do: 'swap', who: 'you' })).toBe('no_dollars');
});
it('is almost fully covered when both kinds of dollar are kept, and a little over half with wages alone', () => {
  const p = full();
  expect(cover(p)).toBeCloseTo(0.974, 3);
  expect((funding.staff_town * 100) / p.created).toBeCloseTo(0.547, 3);
});

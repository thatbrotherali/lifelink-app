import { expect, it } from 'vitest';
import funding from '../../../../docs/civic-credits/data/funding.json';
import { emptyPool, inPool, poolAddsUp, poolStep, year, type Pool, type PoolCommand } from './pool';

const split = { work: 0.6, upkeep: 0.2 };
const run = (p: Pool, ...cs: PoolCommand[]) => cs.reduce((x, c) => { const r = poolStep(x, c, split); if ('refused' in r) throw new Error(`${c.do}: ${r.refused}`); expect(poolAddsUp(r.pool)).toBe(true); return r.pool; }, p);
const refusal = (p: Pool, c: PoolCommand) => { const r = poolStep(p, c, split); return 'refused' in r ? r.refused : 'ok'; };
const month: PoolCommand = { do: 'income', amount: 564_499_083, share: 3_763 };

it('follows the worked month in paper T8 to the cent', () => {
  const p = run(emptyPool(), month, { do: 'take' }, { do: 'work', amount: 20_580 }, { do: 'buy', amount: 8_500 }, { do: 'shop_bill' }, { do: 'bill', amount: 6_000 });
  expect(p.wallets).toEqual({ you: 9_843, shop: 0 });
  expect(p.created - inPool(p)).toBe(24_343 - 14_500);
});
it('creates credits only when something common was paid for', () => {
  const p = run(emptyPool(), month);
  for (const c of [{ do: 'take' }, { do: 'work', amount: 100 }, { do: 'care', amount: 100 }] as PoolCommand[]) expect(run(p, c).created).toBe(p.created);
  expect(refusal(emptyPool(), { do: 'work', amount: 1 })).toBe('pool_low');
  expect(refusal(emptyPool(), { do: 'take' })).toBe('no_offer');
  expect(refusal(run(p, { do: 'take' }), { do: 'take' })).toBe('no_offer');
  expect(refusal(p, { do: 'bill', amount: 1 })).toBe('wallet_low');
  expect(refusal(p, { do: 'income', amount: NaN, share: 1 })).toBe('amount');
});
it('keeps a share that is left or given, for extra care', () => {
  const left = run(emptyPool(), month, { do: 'leave' });
  expect([left.parts.extra, left.left, inPool(left)]).toEqual([3_763, 3_763, left.created]);
  expect(run(left, month, { do: 'give' }).parts.extra).toBe(7_526);
});
it('gives the same broad figures as the script behind paper T7', () => {
  const f = funding;
  expect(f.income.reduce((n, x) => n + x.town, 0)).toBe(f.town_total);
  const y = year({ total: f.town_total, people: f.population.town, split, leaveRate: f.leaving.left_rate, giverRate: f.leaving.giver_rate, giftShare: f.leaving.gift_share, rate: f.rate, careRate: 52, publicBills: f.use_total });
  expect([y.work, y.share, y.hours, y.over]).toEqual([f.split.work, f.split.share, f.work_hours, f.gap]);
  expect(Math.abs(y.left - f.leaving.left)).toBeLessThan(2);
  expect(Math.abs(y.given - f.leaving.given)).toBeLessThan(100);
});

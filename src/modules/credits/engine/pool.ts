import type { Cents } from './types';

/**
 * The common pool (paper T8). It takes in and pays out credits and nothing else. A credit enters once, when something that
 * everyone owns has been paid for. After that it only moves, so what was created is always what the pool and the wallets hold.
 */
export const PARTS = ['work', 'upkeep', 'share', 'extra'] as const;
export type Part = (typeof PARTS)[number];
export interface Split { work: number; upkeep: number }
export interface Pool {
  created: Cents;
  parts: Record<Part, Cents>;
  wallets: Record<string, Cents>;
  /** This month's share, waiting for an answer from the member. */
  offer: Cents;
  month: number;
  left: Cents;
  given: Cents;
  last: Step[];
}
export type StepKind = 'income' | 'took' | 'left' | 'gave' | 'worked' | 'cared' | 'bought' | 'shop_bill' | 'bill';
export interface Step { kind: StepKind; amount: Cents }
export type PoolCommand =
  /** A buyer paid the public for something everyone owns. `share` is what each person is offered of it. */
  | { do: 'income'; amount: Cents; share: Cents }
  | { do: 'take' | 'leave' | 'give' }
  | { do: 'work' | 'care'; amount: Cents }
  | { do: 'buy'; amount: Cents }
  | { do: 'shop_bill' }
  | { do: 'bill'; amount: Cents };
export type PoolRefusal = 'no_offer' | 'pool_low' | 'wallet_low' | 'shop_empty' | 'amount';

export const emptyPool = (): Pool => ({ created: 0, parts: { work: 0, upkeep: 0, share: 0, extra: 0 }, wallets: { you: 0, shop: 0 }, offer: 0, month: 0, left: 0, given: 0, last: [] });
const whole = (n: number) => Number.isSafeInteger(n) && n > 0;

/** Rounding goes to everyone's share, so that no part of a credit is lost. */
export function divide(amount: Cents, split: Split): { work: Cents; upkeep: Cents; share: Cents } {
  const work = Math.round(amount * split.work);
  const upkeep = Math.round(amount * split.upkeep);
  return { work, upkeep, share: amount - work - upkeep };
}
function pour(p: Pool, amount: Cents, split: Split): Pool['parts'] {
  const d = divide(amount, split);
  return { ...p.parts, work: p.parts.work + d.work, upkeep: p.parts.upkeep + d.upkeep, share: p.parts.share + d.share };
}

export function poolStep(p: Pool, c: PoolCommand, split: Split): { pool: Pool } | { refused: PoolRefusal } {
  const you = p.wallets.you ?? 0;
  const shop = p.wallets.shop ?? 0;
  const done = (kind: StepKind, amount: Cents, change: Partial<Pool>) => ({ pool: { ...p, ...change, last: [...p.last, { kind, amount }].slice(-40) } });
  if ('amount' in c && !whole(c.amount)) return { refused: 'amount' };
  switch (c.do) {
    case 'income': {
      const parts = pour(p, c.amount, split);
      // A share that was not answered simply stays in the pool.
      const offer = Math.min(c.share, parts.share);
      return done('income', c.amount, { created: p.created + c.amount, parts, offer, month: p.month + 1 });
    }
    case 'take':
    case 'leave':
    case 'give': {
      if (p.offer <= 0) return { refused: 'no_offer' };
      const parts = { ...p.parts, share: p.parts.share - p.offer };
      if (c.do === 'take') return done('took', p.offer, { parts, offer: 0, wallets: { ...p.wallets, you: you + p.offer } });
      // Left or given, it pays for extra care. It never leaves the pool.
      const next = { parts: { ...parts, extra: parts.extra + p.offer }, offer: 0 };
      return c.do === 'leave' ? done('left', p.offer, { ...next, left: p.left + p.offer }) : done('gave', p.offer, { ...next, given: p.given + p.offer });
    }
    case 'work':
    case 'care': {
      // Approved care is paid from the work part first, so that nobody's care depends on what others gave.
      if (p.parts.work < c.amount) return { refused: 'pool_low' };
      return done(c.do === 'work' ? 'worked' : 'cared', c.amount, { parts: { ...p.parts, work: p.parts.work - c.amount }, wallets: { ...p.wallets, you: you + c.amount } });
    }
    case 'buy':
      if (you < c.amount) return { refused: 'wallet_low' };
      return done('bought', c.amount, { wallets: { ...p.wallets, you: you - c.amount, shop: shop + c.amount } });
    case 'shop_bill':
      if (shop <= 0) return { refused: 'shop_empty' };
      return done('shop_bill', shop, { wallets: { ...p.wallets, shop: 0 }, parts: pour(p, shop, split) });
    case 'bill':
      if (you < c.amount) return { refused: 'wallet_low' };
      return done('bill', c.amount, { wallets: { ...p.wallets, you: you - c.amount }, parts: pour(p, c.amount, split) });
  }
}
export const inPool = (p: Pool): Cents => PARTS.reduce((n, k) => n + p.parts[k], 0);
export const inWallets = (p: Pool): Cents => Object.values(p.wallets).reduce((a, b) => a + b, 0);
export const poolAddsUp = (p: Pool) => p.created === inPool(p) + inWallets(p) && [...Object.values(p.parts), ...Object.values(p.wallets)].every((n) => Number.isSafeInteger(n) && n >= 0);

export interface YearIn { total: number; people: number; split: Split; leaveRate: number; giverRate: number; giftShare: number; rate: number; careRate: number; publicBills: number }
/** One year in broad figures, in whole credits. An example, not a forecast. */
export function year(y: YearIn) {
  const work = Math.round(y.total * y.split.work);
  const upkeep = Math.round(y.total * y.split.upkeep);
  const share = y.total - work - upkeep;
  const left = Math.round(share * y.leaveRate);
  const given = Math.round((share - left) * y.giverRate * y.giftShare);
  return { work, upkeep, share, left, given, each: share / y.people, hours: Math.round(work / y.rate), careHours: Math.round((left + given) / y.careRate), over: y.total - y.publicBills };
}

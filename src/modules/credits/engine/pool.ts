import { billed, type Bill } from './bill';
import type { Cents } from './types';

/**
 * The common pool (papers T8 and T9). It takes in and pays out credits and nothing else. Credits enter in three ways, kept apart:
 * hours worked in hospitals and schools (owed to the staff), what those places do for the town over the years, and income from what
 * everyone owns. After that a credit only moves, so what was created is always what the pool and the wallets hold.
 */
export const PARTS = ['work', 'upkeep', 'share', 'community', 'extra', 'staff'] as const;
/** Everything but the pay that is owed to staff. */
export const FREE = ['work', 'upkeep', 'share', 'community', 'extra'] as const;
export type Part = (typeof PARTS)[number];
export interface Split { work: number; upkeep: number }
export interface Pool {
  created: Cents;
  /** Credits that ended because somebody swapped them. */
  ended: Cents;
  /** Dollars kept behind the credits: what buyers paid for common resources, and wages that were paid in credits instead. */
  dollars: Cents;
  parts: Record<Part, Cents>;
  wallets: Record<string, Cents>;
  /** This month's share, waiting for an answer from the member. */
  offer: Cents;
  month: number;
  /** Chose pay in credits while the system was new. A later swap never takes this away. */
  forerunner: boolean;
  /** Wants to be named on the founders' roll. */
  named: boolean;
  left: Cents;
  given: Cents;
  last: Step[];
}
export type StepKind = 'joined' | 'named' | 'unnamed' | 'filled' | 'month' | 'paid_staff' | 'project' | 'shop_pays' | 'swapped' | 'shop_swapped' | 'took' | 'left' | 'gave' | 'worked' | 'cared' | 'bought' | 'shop_bill' | 'bill';
export interface Step { kind: StepKind; amount: Cents; bill?: Bill }
export type PoolCommand =
  /** A year's credits from all three sources. `share` is what each person is offered a month. */
  | { do: 'fill'; resources: Cents; benefit: Cents; staff: Cents; share: Cents }
  | { do: 'month'; share: Cents }
  /** One thank-you for a forerunner, after the first confirmed work, so that no account is made for the bonus alone. */
  | { do: 'join'; amount: Cents }
  | { do: 'roll'; on: boolean }
  | { do: 'pay_staff'; amount: Cents }
  | { do: 'project'; amount: Cents }
  | { do: 'take' | 'leave' | 'give' }
  /** The whole price leaves the pool, and each part goes to whoever did or carries it. */
  | { do: 'work' | 'care'; bill: Bill }
  | { do: 'buy'; amount: Cents }
  /** The shop pays its own worker (you) out of the credits it took. */
  | { do: 'shop_pays'; amount: Cents }
  | { do: 'swap'; who: 'you' | 'shop' }
  | { do: 'shop_bill' }
  | { do: 'bill'; amount: Cents };
export type PoolRefusal = 'no_offer' | 'pool_low' | 'wallet_low' | 'shop_empty' | 'amount' | 'year_over' | 'staff_paid' | 'shop_low' | 'nothing' | 'no_dollars' | 'no_work' | 'joined_already' | 'not_joined';

export const emptyPool = (): Pool => ({ created: 0, ended: 0, dollars: 0, parts: { work: 0, upkeep: 0, share: 0, community: 0, extra: 0, staff: 0 }, wallets: { you: 0, later: 0, support: 0, shop: 0, staff: 0 }, offer: 0, month: 0, forerunner: false, named: false, left: 0, given: 0, last: [] });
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
    case 'fill': {
      if (![c.resources, c.benefit, c.staff, c.share].every(whole)) return { refused: 'amount' };
      const sum = c.resources + c.benefit + c.staff;
      const parts = pour(p, c.resources, split);
      // The three never mix: pay goes to the staff who earned it, the benefit to the town, and only common income is split.
      return done('filled', sum, { created: p.created + sum, dollars: p.dollars + c.resources + c.staff, parts: { ...parts, community: parts.community + c.benefit, staff: parts.staff + c.staff }, offer: Math.min(c.share, parts.share), month: 1 });
    }
    case 'month':
      if (!whole(c.share)) return { refused: 'amount' };
      if (p.month >= 12) return { refused: 'year_over' };
      // A share that was not answered simply stays in the pool.
      return done('month', c.share, { offer: Math.min(c.share, p.parts.share), month: p.month + 1 });
    case 'join':
      if (p.forerunner) return { refused: 'joined_already' };
      if (!p.wallets.later) return { refused: 'no_work' };
      if (p.parts.community < c.amount) return { refused: 'pool_low' };
      return done('joined', c.amount, { forerunner: true, parts: { ...p.parts, community: p.parts.community - c.amount }, wallets: { ...p.wallets, you: you + c.amount } });
    case 'roll':
      if (!p.forerunner) return { refused: 'not_joined' };
      return done(c.on ? 'named' : 'unnamed', 0, { named: c.on });
    case 'pay_staff':
      if (p.parts.staff < c.amount) return { refused: 'staff_paid' };
      return done('paid_staff', c.amount, { parts: { ...p.parts, staff: p.parts.staff - c.amount }, wallets: { ...p.wallets, staff: (p.wallets.staff ?? 0) + c.amount } });
    case 'project':
      if (p.parts.community < c.amount) return { refused: 'pool_low' };
      return done('project', c.amount, { parts: { ...p.parts, community: p.parts.community - c.amount }, wallets: { ...p.wallets, shop: shop + c.amount } });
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
      const { now, later, support } = c.bill;
      if (![now, later, support].every(whole)) return { refused: 'amount' };
      const sum = billed(c.bill);
      if (p.parts.work < sum) return { refused: 'pool_low' };
      const { pool } = done(c.do === 'work' ? 'worked' : 'cared', sum, { parts: { ...p.parts, work: p.parts.work - sum }, wallets: { ...p.wallets, you: you + now, later: (p.wallets.later ?? 0) + later, support: (p.wallets.support ?? 0) + support } });
      return { pool: { ...pool, last: [...pool.last.slice(0, -1), { kind: c.do === 'work' ? 'worked' : 'cared', amount: sum, bill: c.bill }] } };
    }
    case 'buy':
      if (you < c.amount) return { refused: 'wallet_low' };
      return done('bought', c.amount, { wallets: { ...p.wallets, you: you - c.amount, shop: shop + c.amount } });
    case 'shop_pays':
      if (shop < c.amount) return { refused: 'shop_low' };
      return done('shop_pays', c.amount, { wallets: { ...p.wallets, shop: shop - c.amount, you: you + c.amount } });
    case 'swap': {
      // One for one, for anyone, with no reason asked. The credit ends as the dollar goes out.
      const held = c.who === 'you' ? you : shop;
      if (held <= 0) return { refused: 'nothing' };
      // A forerunner's dollars are kept first. Nobody else's swap can use them.
      const kept = c.who !== 'you' && p.forerunner ? you + (p.wallets.later ?? 0) : 0;
      if (p.dollars - kept < held) return { refused: 'no_dollars' };
      return done(c.who === 'you' ? 'swapped' : 'shop_swapped', held, { wallets: { ...p.wallets, [c.who]: 0 }, ended: p.ended + held, dollars: p.dollars - held });
    }
    case 'shop_bill':
      if (shop <= 0) return { refused: 'shop_empty' };
      return done('shop_bill', shop, { wallets: { ...p.wallets, shop: 0 }, parts: pour(p, shop, split) });
    case 'bill':
      if (you < c.amount) return { refused: 'wallet_low' };
      return done('bill', c.amount, { wallets: { ...p.wallets, you: you - c.amount }, parts: pour(p, c.amount, split) });
  }
}
export const inPool = (p: Pool): Cents => PARTS.reduce((n, k) => n + p.parts[k], 0);
export const freeInPool = (p: Pool): Cents => FREE.reduce((n, k) => n + p.parts[k], 0);
export const inWallets = (p: Pool): Cents => Object.values(p.wallets).reduce((a, b) => a + b, 0);
/** How much of all credits could be swapped at once. 1 means every one. */
export const cover = (p: Pool) => { const live = inPool(p) + inWallets(p); return live === 0 ? 1 : p.dollars / live; };
export const poolAddsUp = (p: Pool) => p.created === inPool(p) + inWallets(p) + p.ended && [...Object.values(p.parts), ...Object.values(p.wallets)].every((n) => Number.isSafeInteger(n) && n >= 0);

export interface YearIn { total: number; staff: number; benefit: number; people: number; split: Split; leaveRate: number; giverRate: number; giftShare: number; rate: number; careRate: number; publicBills: number }
/** One year in broad figures, in whole credits. An example, not a forecast. */
export function year(y: YearIn) {
  const work = Math.round(y.total * y.split.work);
  const upkeep = Math.round(y.total * y.split.upkeep);
  const share = y.total - work - upkeep;
  const left = Math.round(share * y.leaveRate);
  const given = Math.round((share - left) * y.giverRate * y.giftShare);
  return { work, upkeep, share, left, given, each: share / y.people, hours: Math.round(work / y.rate), careHours: Math.round((left + given) / y.careRate), all: y.total + y.staff + y.benefit, over: y.total + y.staff + y.benefit - y.publicBills };
}

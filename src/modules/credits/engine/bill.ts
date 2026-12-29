import funding from '../content/funding.json';
import type { Cents } from './types';

/** The whole price of some work, and who receives which part of it (author-8). */
export interface Bill { now: Cents; later: Cents; support: Cents }
export const billed = (b: Bill): Cents => b.now + b.later + b.support;
/**
 * Only one official price can be opened in full. Other jobs borrow its parts, so the result is an example. The pay rate already holds
 * the profit share, so no part is left without a name.
 */
export function billFor(rate: Cents, hours = 1): Bill {
  const { billed: price, now: own, later: kept } = funding.bill;
  const whole = Math.round((rate * price) / own);
  const later = Math.round((rate * kept) / own);
  return { now: rate * hours, later: later * hours, support: (whole - rate - later) * hours };
}

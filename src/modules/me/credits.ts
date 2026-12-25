import { getStore } from '@/core';

/** One line of the demo ledger. Positive amounts were "given", negative "used". */
export interface CreditEntry {
  activity: Activity;
  amount: number;
  at: string;
}
export const EARN = { garden: 10, lesson: 15, repair: 5 } as const;
export const SPEND = { tools: 8, workshop: 20 } as const;
export type Activity = keyof typeof EARN | keyof typeof SPEND;

export const credits = getStore<CreditEntry>('me', 'credits');

export const balanceOf = (entries: { value: CreditEntry }[]) => entries.reduce((sum, e) => sum + e.value.amount, 0);

/** Adds an example. Resolves false when the balance is too low to use that many. */
export async function record(activity: Activity): Promise<boolean> {
  const amount = activity in EARN ? EARN[activity as keyof typeof EARN] : -SPEND[activity as keyof typeof SPEND];
  const entries = await credits.list();
  if (balanceOf(entries) + amount < 0) return false;
  const at = new Date().toISOString();
  // Keys sort by time; the counter keeps two taps in the same millisecond apart.
  await credits.put(`${at}-${String(entries.length).padStart(6, '0')}`, { activity, amount, at });
  return true;
}

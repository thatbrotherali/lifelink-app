/** The trial on this device: made-up places, one ledger, and the steps each side can take. */
import { getStore } from '@/core';
import { balance, creditsFor, MAX_HOURS, refusal, type Holder, type Move, type Refusal } from './ledger';

export interface Business { id: string; name: string; about: string }
export interface Program { id: string; name: string; about: string }
/** Something a business stands behind, that credits can be used for. */
export interface Pledge { business: string; title: string; price: number; left: number }
/** Work a program needs. "taken": the member said yes. "done": the member says it is finished. */
export interface Shift { program: string; title: string; hours: number; state: 'open' | 'taken' | 'done' | 'confirmed' }

/** Invented for the trial. Real organisations appear only once they have agreed. */
export const BUSINESSES = ['bakery', 'tools', 'cinema'] as const;
export const PROGRAMS = ['garden', 'phones', 'meals'] as const;

export const moves = getStore<Move>('market', 'moves');
export const pledges = getStore<Pledge>('market', 'pledges');
export const shifts = getStore<Shift>('market', 'shifts');

const START_PLEDGES: Record<string, Pledge> = {
  'a-bread': { business: 'bakery', title: 'market.seed.bread', price: 5, left: 20 },
  'b-drill': { business: 'tools', title: 'market.seed.drill', price: 10, left: 4 },
  'c-film': { business: 'cinema', title: 'market.seed.film', price: 15, left: 30 },
};
const START_SHIFTS: Record<string, Shift> = {
  'a-plant': { program: 'garden', title: 'market.seed.plant', hours: 2, state: 'open' },
  'b-teach': { program: 'phones', title: 'market.seed.teach', hours: 1, state: 'open' },
  'c-drive': { program: 'meals', title: 'market.seed.drive', hours: 3, state: 'open' },
};

// One step at a time, so that a double tap cannot use the same credits twice.
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work);
  queue = next.catch(() => undefined);
  return next;
}
export type Outcome = { ok: true } | { ok: false; reason: Refusal | 'gone' };
const OK: Outcome = { ok: true };

async function add(move: Omit<Move, 'at'>): Promise<Outcome> {
  const entries = await moves.list();
  const full: Move = { ...move, at: new Date().toISOString() };
  const reason = refusal(entries.map((e) => e.value), full);
  if (reason) return { ok: false, reason };
  await moves.put(`${full.at}-${String(entries.length).padStart(6, '0')}`, full);
  return OK;
}

export const start = () => inTurn(async () => {
  if ((await shifts.count()) > 0) return;
  for (const [id, p] of Object.entries(START_PLEDGES)) await pledges.put(id, p);
  for (const [id, s] of Object.entries(START_SHIFTS)) await shifts.put(id, s);
});
export const reset = () => inTurn(async () => {
  await moves.clear();
  await pledges.clear();
  await shifts.clear();
});

const step = (id: string, from: Shift['state'], to: Shift['state']) => inTurn(async (): Promise<Outcome> => {
  const shift = await shifts.get(id);
  if (shift?.state !== from) return { ok: false, reason: 'gone' };
  await shifts.put(id, { ...shift, state: to });
  return OK;
});
export const takeShift = (id: string) => step(id, 'open', 'taken');
export const dropShift = (id: string) => step(id, 'taken', 'open');
export const finishShift = (id: string) => step(id, 'taken', 'done');
/** The program says it was not finished. No credits, and the member can go on with it. */
export const declineShift = (id: string) => step(id, 'done', 'taken');
/** The only place where credits come into being. */
export const confirmShift = (id: string) => inTurn(async (): Promise<Outcome> => {
  const shift = await shifts.get(id);
  if (shift?.state !== 'done') return { ok: false, reason: 'gone' };
  const outcome = await add({ kind: 'issue', to: 'me', amount: creditsFor(shift.hours), ref: id });
  if (outcome.ok) await shifts.put(id, { ...shift, state: 'confirmed' });
  return outcome;
});
export const postShift = (program: string, title: string, hours: number) => inTurn(async (): Promise<Outcome> => {
  if (!title.trim() || !(hours > 0 && hours <= MAX_HOURS)) return { ok: false, reason: 'amount' };
  await shifts.put(crypto.randomUUID(), { program, title: title.trim(), hours, state: 'open' });
  return OK;
});

export const redeemPledge = (id: string, by: Holder) => inTurn(async (): Promise<Outcome> => {
  const pledge = await pledges.get(id);
  if (!pledge || pledge.left < 1) return { ok: false, reason: 'gone' };
  const outcome = await add({ kind: 'use', from: by, to: `business:${pledge.business}`, amount: pledge.price, ref: id });
  if (outcome.ok) await pledges.put(id, { ...pledge, left: pledge.left - 1 });
  return outcome;
});
export const postPledge = (business: string, title: string, price: number, left: number) => inTurn(async (): Promise<Outcome> => {
  if (!title.trim() || !Number.isInteger(price) || price < 1 || !Number.isInteger(left) || left < 1) return { ok: false, reason: 'amount' };
  await pledges.put(crypto.randomUUID(), { business, title: title.trim(), price, left });
  return OK;
});

export const give = (program: string, amount: number) => inTurn(() => add({ kind: 'give', from: 'me', to: `program:${program}`, amount }));
export const passOn = (business: string, program: string) => inTurn(async () =>
  add({ kind: 'pass', from: `business:${business}`, to: `program:${program}`, amount: balance((await moves.list()).map((e) => e.value), `business:${business}`) }));
export const retire = (business: string) => inTurn(async () =>
  add({ kind: 'retire', from: `business:${business}`, amount: balance((await moves.list()).map((e) => e.value), `business:${business}`) }));

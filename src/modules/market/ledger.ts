/**
 * The Civic Credits trial ledger. Pure rules, no storage.
 *
 * 1. Work creates credits, nothing else does: only a program that confirms finished hours can issue them.
 * 2. Businesses back credits; they cannot buy or create them. What they pledge gives credits a use.
 * 3. Credits only move. What was issued always equals what everyone holds plus what has been retired.
 * 4. Nobody can go below zero, so there is no debt.
 */
export const PER_HOUR = 10;
export const MAX_HOURS = 8;

/** "me", "business:<id>" or "program:<id>". */
export type Holder = 'me' | `business:${string}` | `program:${string}`;
export type MoveKind = 'issue' | 'use' | 'give' | 'pass' | 'retire';
export interface Move {
  kind: MoveKind;
  amount: number;
  /** Missing when credits are created. */
  from?: Holder;
  /** Missing when credits are retired. */
  to?: Holder;
  /** The confirmed shift or the pledge it belongs to. */
  ref?: string;
  at: string;
}
export type Refusal = 'amount' | 'route' | 'duplicate' | 'balance';

export const creditsFor = (hours: number) => Math.round(hours * PER_HOUR);
export const balance = (moves: Move[], who: Holder) =>
  moves.reduce((sum, m) => sum + (m.to === who ? m.amount : 0) - (m.from === who ? m.amount : 0), 0);

const is = (who: Holder | undefined, type: string) => who?.startsWith(`${type}:`) ?? false;
function routeAllowed({ kind, from, to, ref }: Move): boolean {
  switch (kind) {
    case 'issue': return from === undefined && to === 'me' && ref !== undefined;
    case 'use': return (from === 'me' || is(from, 'program')) && is(to, 'business') && ref !== undefined;
    case 'give': return from === 'me' && is(to, 'program');
    case 'pass': return is(from, 'business') && is(to, 'program');
    case 'retire': return is(from, 'business') && to === undefined;
  }
}

/** Why a move may not happen, or undefined when it may. */
export function refusal(moves: Move[], move: Move): Refusal | undefined {
  if (!Number.isInteger(move.amount) || move.amount <= 0) return 'amount';
  if (!routeAllowed(move)) return 'route';
  if (move.kind === 'issue' && move.amount > creditsFor(MAX_HOURS)) return 'amount';
  if (move.kind === 'issue' && moves.some((m) => m.kind === 'issue' && m.ref === move.ref)) return 'duplicate';
  if (move.from && balance(moves, move.from) < move.amount) return 'balance';
  return undefined;
}

export interface Totals { issued: number; used: number; given: number; retired: number; held: number; hours: number }
/** The public page. Totals only: it never says who did what. */
export function totals(moves: Move[]): Totals {
  const sum = (...kinds: MoveKind[]) => moves.reduce((n, m) => n + (kinds.includes(m.kind) ? m.amount : 0), 0);
  const holders = new Set(moves.flatMap((m) => [m.from, m.to]).filter((h): h is Holder => h !== undefined));
  const issued = sum('issue');
  return {
    issued,
    used: sum('use'),
    given: sum('give', 'pass'),
    retired: sum('retire'),
    held: [...holders].reduce((n, h) => n + balance(moves, h), 0),
    hours: issued / PER_HOUR,
  };
}
export const addsUp = (t: Totals) => t.issued === t.held + t.retired;

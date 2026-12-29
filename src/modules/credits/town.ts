import parameters from './content/parameters.json';
import pilot from './content/pilot.json';
import qualifications from './content/qualifications.json';
import rolesData from './content/roles.json';
import verification from './content/verification.json';
import { apply, DAY, decide, emptyState, outstanding, held, type Command, type Result } from './engine/rules';
import type { Actor, Cents, Config, Entry, State } from './engine/types';

/** Wattlemere: the invented town, set up from the working groups' own numbers. Changing a paper's number changes the practice. */
export interface Job {
  id: string; name: string; domain: string; plain: string; does: string[]; needs: string[]; requires: string[][]; rate: number; casual_rate: number; working: string; level: string;
  proofs: string[]; replaces_paid_job_check: string; status: string; floor_is_general?: boolean;
  legal_floor: { amount: number; source_name: string; source_url: string; date: string };
  market: { pay: number; source_name: string; source_url: string; date: string } | null;
}
export const jobs = rolesData.roles as unknown as Job[];
export const jobsAsOf = rolesData.as_of;
export const areas = [...new Set(jobs.map((j) => j.domain))];
export const jobById = (id: string | undefined) => jobs.find((j) => j.id === id);
export const proofs = verification.proofs as { id: string; name: string; plain: string; who: string; keeps: string; never_keeps: string }[];
export const shops = pilot.shops;
export const bodies = pilot.public_bodies;
export const people = pilot.people;

export const cents = (n: number): Cents => Math.round(n * 100);
const { limits, more_limits: more } = verification;
const names = new Map(qualifications.map((q) => [q.id, q]));
export const certificate = (id: string) => names.get(id)!;
export const config: Config = {
  requires: Object.fromEntries(jobs.map((j) => [j.id, j.requires])),
  cashCoverMin: parameters.cash_cover_min.pilot.value,
  fullCoverMin: parameters.full_cover_min.value,
  walletCap: cents(parameters.wallet_cap.person.value),
  townCap: cents(parameters.town_cap.outstanding.value),
  swapLook: cents(2_000),
  maxHoursDay: limits.max_hours_day,
  maxHoursWeek: limits.max_hours_week,
  lateCardHours: more.emergency_card_hours,
  lateDays: limits.late_entry_days,
  gapMinutes: more.roster_gap_minutes,
  pairLimit: limits.pair_repeat_limit,
  pairDays: more.pair_repeat_window_days,
  confirmsPerDay: limits.supervisor_max_per_day,
  confirmsNeeded: 2,
  resourceSplit: { reserve: parameters.resource_split.cash_reserve.value, upkeep: parameters.resource_split.upkeep.value, community: parameters.resource_split.community_dividend.value },
};

const H = 60;
export const ME = 'you';
export const SITE = 'centre';
/** People at the centre who can confirm. All invented. They take turns, because the same two may not always sign for the same person. */
export const CONFIRMERS = ['Priya', 'Sam', 'Noor', 'Ellis'] as const;
export const FIRST: string = CONFIRMERS[0];
export const SECOND: string = CONFIRMERS[1];
export const confirmersFor = (n: number): [string, string] => { const i = n % CONFIRMERS.length; return [CONFIRMERS[i]!, CONFIRMERS[(i + 1) % CONFIRMERS.length]!]; };
export const actor = (role: Actor['role'], id: string): Actor => ({ role, id });
/** The bodies that end the credits they receive. The others swap them, like a shop. */
export const acceptors = bodies.filter((b) => b.handling === 'retire');
export const STARTING_RESERVE = cents(5_000);

export interface World { state: State; entries: Entry[]; now: number }
export function step(w: World, c: Command): { world: World; result: Result } {
  const result = decide(w.state, c);
  if (!result.ok) return { world: w, result };
  return { result, world: { state: result.entries.reduce(apply, w.state), entries: [...w.entries, ...result.entries], now: Math.max(w.now, c.at) } };
}
export function play(w: World, commands: Command[]): World {
  return commands.reduce((x, c) => step(x, c).world, w);
}

const rateOf = (job: string) => cents(jobById(job)!.casual_rate);
export const shiftTimes = (day: number, hours: number) => ({ start: day * DAY + 8 * H, end: day * DAY + 8 * H + hours * H + (hours > 5 ? 30 : 0), breakMinutes: hours > 5 ? 30 : 0 });
export const bookFor = (id: string, worker: string, job: string, day: number, hours: number, at: number, holds?: string[]): Command =>
  ({ do: 'book', at, by: actor('site', SITE), id, worker, job, rate: rateOf(job), holds, ...shiftTimes(day, hours) });
const whole = (id: string, worker: string, job: string, day: number, hours: number): Command[] => {
  const t = shiftTimes(day, hours);
  return [
    // The invented people hold what their job asks for.
    bookFor(id, worker, job, day, hours, day * DAY, jobById(job)!.requires.flat()),
    { do: 'record', at: t.end + 5, by: actor('worker', worker), shift: id, ...t },
    { do: 'confirm', at: t.end + 10, by: actor('confirmer', FIRST), shift: id },
    { do: 'confirm', at: t.end + 20, by: actor('confirmer', SECOND), shift: id },
    { do: 'pay', at: (day + 1) * DAY, by: actor('clearinghouse', 'clearinghouse'), second: 'council', shift: id },
  ];
};
const buy = (id: string, who: string, shop: string, amount: number, at: number): Command => ({ do: 'spend', at, by: actor('member', who), id, shop, amount: cents(amount) });

/** Monday to Wednesday have already happened, so that the town is not empty. Each step went through the same rules. */
export function newTown(): World {
  const empty: World = { state: emptyState(config, Object.fromEntries(acceptors.map((b) => [b.id, cents((b.ceiling_12_months ?? 0) / 100)]))), entries: [], now: 0 };
  const workers = people.filter((p) => p.earns && p.role_id && jobById(p.role_id)).slice(0, 3);
  const [a, b, c] = workers.map((p) => ({ id: p.id, job: p.role_id! }));
  const list: Command[] = [
    { do: 'fund', at: 0, by: actor('treasury', 'trustee'), amount: STARTING_RESERVE },
    ...whole('w1', a!.id, a!.job, 0, 4), ...whole('w2', b!.id, b!.job, 0, 6), ...whole('w3', c!.id, c!.job, 1, 3),
    buy('p1', a!.id, 's1', 62.4, DAY + 10 * H), buy('p2', b!.id, 's2', 16, DAY + 12 * H), buy('p3', b!.id, 's5', 18, DAY + 13 * H), buy('p4', c!.id, 's1', 41.9, 2 * DAY + 9 * H),
    { do: 'bill', at: 2 * DAY + 10 * H, by: actor('member', b!.id), body: 'b1', amount: cents(45) },
    { do: 'swap', at: 2 * DAY + 17 * H, by: actor('shop', 's1'), amount: cents(80) },
  ];
  // As they would have happened: in the order of the clock.
  return play(empty, list.map((x, i) => ({ x, i })).sort((p, q) => p.x.at - q.x.at || p.i - q.i).map(({ x }) => x));
}
export const START_DAY = 3;
export const mine = (s: State) => held(s, `person:${ME}`);
export const shopHolds = (s: State) => shops.map((x) => ({ ...x, holds: held(s, `shop:${x.id}`) })).filter((x) => x.holds > 0);
export const inHands = outstanding;

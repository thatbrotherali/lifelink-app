/** Amounts are whole hundredths, so that nothing is ever lost to rounding. 100 = one credit, or one dollar. */
export type Cents = number;
export type Unit = 'credit' | 'cash';

/**
 * Who holds something. "outside" is where cash comes from and goes to. "created" and "retired" are the two ends of a
 * credit's life: created is always at or below zero, retired at or above it.
 */
export type Account = `person:${string}` | `shop:${string}` | `public:${string}` | 'reserve' | 'created' | 'retired' | 'outside';

export interface Line { account: Account; unit: Unit; amount: Cents }

export const EVENT_TYPES = [
  'booked', 'booking_ended', 'work_recorded', 'confirmed', 'held', 'checked', 'created', 'spent', 'refunded', 'swapped', 'bill_paid', 'corrected', 'paid_in_cash',
  'resource_income', 'reserve_in', 'reserve_out', 'dispute_opened', 'dispute_closed', 'stopped', 'restarted',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** What a role may do is in rules.ts. Nobody holds two roles for the same piece of work. */
export type Role = 'site' | 'worker' | 'confirmer' | 'checker' | 'clearinghouse' | 'treasury' | 'shop' | 'member' | 'public' | 'authority';
export interface Actor { role: Role; id: string }

/** One thing that happened. Never changed afterwards: a mistake is put right by a new entry. */
export interface Entry {
  type: EventType;
  /** Practice time, in minutes from the first midnight. */
  at: number;
  by: Actor;
  /** Shift, dispute or purchase it belongs to. */
  ref?: string;
  /** What moved. Each unit adds up to nothing: what one side gives, another receives. */
  lines: Line[];
  /** Plain facts that the rules need later. Never a name, a place or a reason from someone's life. */
  facts?: Record<string, string | number | boolean>;
}

export type ShiftStatus = 'booked' | 'ended' | 'recorded' | 'confirmed' | 'held' | 'paid' | 'paid_cash' | 'refused' | 'disputed' | 'corrected';
export interface Shift {
  id: string;
  worker: string;
  job: string;
  start: number;
  end: number;
  breakMinutes: number;
  rate: Cents;
  recordedAt: number;
  /** Who booked it. That person cannot confirm it. */
  bookedBy: string;
  confirmedBy: string[];
  /** When each of them said yes, in the same order. */
  confirmedAt: number[];
  status: ShiftStatus;
  /** Why a person must look before it is paid. The hours are never cut by the system. */
  look?: Look;
  checked: boolean;
  /** What was taken back by a correction. Given again if the person who appealed was right. */
  owed?: Cents;
}
export type Look = 'no_job_card' | 'more_than_booked' | 'other_day' | 'long_day' | 'long_week' | 'late';

export interface Config {
  /** For each job, groups of certificates. Any one of a group is enough. */
  requires?: Record<string, string[][]>;
  /** Share of credits held and work booked that must be there in cash. 1 = all of it. */
  cashCoverMin: number;
  /** The same, counting signed promises to accept credits for bills. */
  fullCoverMin: number;
  /** The most a person or a shop may hold. Anything over it is paid out in cash, never refused. */
  walletCap: Cents;
  townCap: Cents;
  /** Above this in one day a person looks before the rest is swapped. */
  swapLook: Cents;
  /** In any 24 hours, so that two long shifts cannot meet at midnight. */
  maxHoursDay: number;
  maxHoursWeek: number;
  /** A job card may be made this long after the start, in an emergency. A person then looks. */
  lateCardHours: number;
  /** After this many days a person looks. A late entry is not refused. */
  lateDays: number;
  /** How far recorded time may pass booked time before a person looks. */
  gapMinutes: number;
  /** The same two people may confirm the same worker this often in `pairDays`. */
  pairLimit: number;
  pairDays: number;
  confirmsPerDay: number;
  confirmsNeeded: number;
  resourceSplit: { reserve: number; upkeep: number; community: number };
}

export interface State {
  config: Config;
  balances: Record<string, Cents>;
  shifts: Record<string, Shift>;
  /** Signed promises to accept credits for bills in the next 12 months, by public body. */
  promises: Record<string, Cents>;
  spends: Record<string, { from: Account; shop: string; amount: Cents; refunded: Cents; at: number }>;
  swaps: { who: Account; amount: Cents; at: number }[];
  stopped: boolean;
  /** The time of the last entry. Nothing can be written down before it. */
  clock: number;
  /** Who has asked for something that is waiting for a second person. */
  waitingKey?: { what: 'restart' | 'take'; amount?: Cents; by: string };
  count: number;
}

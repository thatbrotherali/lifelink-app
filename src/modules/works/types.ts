/** Local works: things that need doing, who will do them, and who says that they were done. */
export const TERMS = ['voluntary', 'credited', 'paid'] as const;
export type Terms = (typeof TERMS)[number];

/** What an organiser publishes. */
export interface Work {
  id: string;
  title: string;
  about: string;
  /** Who organises it: a council, a group, or a neighbour's name. */
  org: string;
  contact?: string;
  country?: string;
  place: string;
  /** A day as "2027-01-30". Without one it is open until the organiser closes it. */
  day?: string;
  when?: string;
  /** For each person. */
  hours: number;
  people: number;
  skills: string[];
  terms: Terms;
  /** Only with "paid". */
  pay?: string;
  /** Who answers for safety and insurance. */
  cover?: string;
  /** Checks that are needed first, such as one for working with children. */
  checks?: string;
  /** Last change. A newer version of the same work replaces the older one. */
  at: string;
  closed?: true;
}
/** What a member sends to the organiser. */
export interface Claim {
  work: string;
  /** The organiser's key: the message is meant for them only. */
  organiser: string;
  name: string;
  contact?: string;
  note?: string;
  at: string;
  /** The member cannot come after all. */
  off?: true;
  /** The member says that it is done, and asks for the hours. Older versions of LifeLink read it as an ordinary answer. */
  did?: true;
}
/** What the organiser gives the member afterwards. */
export interface Done {
  work: string;
  title: string;
  org: string;
  place: string;
  /** The key of the member who did it. */
  person: string;
  name: string;
  hours: number;
  skills: string[];
  day: string;
  /** What the work changed, in the organiser's words. */
  result?: string;
  at: string;
}
export interface Kinds { work: Work; claim: Claim; done: Done }
export type Kind = keyof Kinds;
/** Something signed. `body` is the exact text that was signed. */
export interface Signed { kind: Kind; body: string; key: string; sig: string }
export type Opened = { [K in Kind]: { kind: K; data: Kinds[K]; key: string; signed: Signed } }[Kind];

export const LENGTH = { title: 100, about: 1200, short: 120, skill: 40, note: 300 };
export const MOST = { skills: 6, people: 500, hours: 40 };

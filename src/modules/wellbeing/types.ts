/** Words, not numbers: nothing here is a score. The order runs from low to high, for the charts only. */
export const MOODS = ['very-low', 'low', 'between', 'good', 'very-good'] as const;
export const ENERGIES = ['very-tired', 'tired', 'between', 'lively', 'very-lively'] as const;
export const ACTIVITIES = ['none', 'little', 'some', 'lot'] as const;
export type Mood = (typeof MOODS)[number];
export type Energy = (typeof ENERGIES)[number];
export type Activity = (typeof ACTIVITIES)[number];

/** One for each day, kept under its date. Every part is optional. */
export interface Entry {
  mood?: Mood;
  /** Hours, to the nearest quarter. */
  sleep?: number;
  activity?: Activity;
  energy?: Energy;
  note?: string;
  /** When it was last changed. */
  at: string;
}
/** A date as "2026-12-26", in the member's own time zone. */
export type Day = string;

export interface Medicine {
  name: string;
  /** Free text, copied by the member. LifeLink never reads, checks or suggests it. */
  amount?: string;
  when?: string;
  note?: string;
}
export interface Appointment {
  day: Day;
  time?: string;
  who: string;
  where?: string;
  note?: string;
}
export interface Person {
  name: string;
  phone: string;
}

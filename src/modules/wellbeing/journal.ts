import { getStore, type StoreEntry } from '@/core';
import type { Appointment, Day, Entry, Medicine, Person } from './types';

export const entries = getStore<Entry>('wellbeing', 'entries');
export const medicines = getStore<Medicine>('wellbeing', 'medicines');
export const appointments = getStore<Appointment>('wellbeing', 'appointments');
export const people = getStore<Person>('wellbeing', 'people');

export const dayOf = (d: Date): Day =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Noon, so that no change of clocks can move it to another day. */
export const dateOf = (day: Day): Date => new Date(`${day}T12:00:00`);
export const addDays = (day: Day, n: number): Day => {
  const d = dateOf(day);
  d.setDate(d.getDate() + n);
  return dayOf(d);
};
export const daysUntil = (last: Day, count: number): Day[] => Array.from({ length: count }, (_, i) => addDays(last, i - count + 1));

export const isEmpty = (e: Omit<Entry, 'at'>): boolean => !e.mood && e.sleep === undefined && !e.activity && !e.energy && !e.note;

/** Undefined for anything that is not a possible number of hours in a day. */
export function parseSleep(text: string): number | undefined {
  const n = Number(text.trim().replace(',', '.'));
  return text.trim() && Number.isFinite(n) && n >= 0 && n <= 24 ? Math.round(n * 4) / 4 : undefined;
}

export type ByDay = ReadonlyMap<Day, Entry>;
export const byDay = (all: StoreEntry<Entry>[]): ByDay => new Map(all.map((e) => [e.key, e.value]));

/** Reading older than now first. Without a time, an appointment counts for the whole day. */
export const isPast = (a: Appointment, now = new Date()): boolean => new Date(`${a.day}T${a.time || '23:59'}:59`) < now;

import { formatDate, t, type RecordFact } from '@/core';
import { appointments, dateOf, dayOf, daysUntil, entries, isPast, medicines } from './journal';

/** Counts and dates only. What was written, moods and names of medicines stay in Health. */
export async function record(): Promise<RecordFact[]> {
  const [days, visits, pills] = [await entries.list(), await appointments.list(), await medicines.count()];
  const week = new Set(daysUntil(dayOf(new Date()), 7));
  const lately = days.filter((d) => week.has(d.key)).length;
  const facts: RecordFact[] = [];
  if (lately) facts.push({ area: 'health', kind: 'now', title: t('wellbeing.record.days', { count: lately }), to: '/wellbeing' });
  else facts.push({ area: 'health', kind: 'next', title: t('wellbeing.record.write'), to: '/wellbeing' });
  if (pills) facts.push({ area: 'health', kind: 'now', title: t('wellbeing.record.medicines', { count: pills }), to: '/wellbeing/health' });
  const next = visits.map((v) => v.value).filter((a) => !isPast(a)).sort((a, b) => a.day.localeCompare(b.day))[0];
  if (next) facts.push({ area: 'health', kind: 'next', title: t('wellbeing.record.visit', { date: formatDate(dateOf(next.day)) }), at: next.day, to: '/wellbeing/health' });
  return facts;
}

/** The summary a member may show to a clinician. Made here, from what they chose to put in. */
import { formatDate, formatNumber, t, type StoreEntry } from '@/core';
import { dateOf, type ByDay } from './journal';
import { observe } from './observations';
import type { Appointment, Day, Medicine } from './types';

export interface SummaryChoice {
  journal: boolean;
  notes: boolean;
  medicines: boolean;
  appointments: boolean;
}
export interface Section {
  title: string;
  /** The first row holds the headings. */
  rows?: string[][];
  lines?: string[];
}
export interface SummaryData {
  days: Day[];
  entries: ByDay;
  medicines: StoreEntry<Medicine>[];
  appointments: StoreEntry<Appointment>[];
}
const short = (d: Day) => formatDate(dateOf(d), { weekday: 'short', day: 'numeric', month: 'short' });

export function buildSummary(data: SummaryData, choice: SummaryChoice): Section[] {
  const { days, entries } = data;
  const out: Section[] = [];
  const written = days.filter((d) => entries.has(d));
  if (choice.journal) {
    const rows = written.flatMap((d) => {
      const e = entries.get(d)!;
      if (e.sleep === undefined && !e.mood && !e.energy && !e.activity) return [];
      return [[short(d), e.sleep === undefined ? '-' : formatNumber(e.sleep), ...(['mood', 'energy', 'activity'] as const).map((k) => (e[k] ? t(`wellbeing.${k}.${e[k]}`) : '-'))]];
    });
    const seen = observe(entries, days).map((o) => t(`wellbeing.see.${o.key}`, o.params));
    out.push({
      title: t('wellbeing.summary.journal', { count: rows.length, of: days.length }),
      ...(rows.length ? { rows: [['day', 'sleep', 'mood', 'energy', 'activity'].map((k) => t(`wellbeing.${k}`)), ...rows] } : {}),
      lines: rows.length ? seen : [t('wellbeing.summary.nothing')],
    });
  }
  if (choice.notes) {
    const lines = written.flatMap((d) => (entries.get(d)!.note ? [`${short(d)}: ${entries.get(d)!.note}`] : []));
    out.push({ title: t('wellbeing.summary.notes'), lines: lines.length ? lines : [t('wellbeing.summary.nothing')] });
  }
  if (choice.medicines) {
    const rows = data.medicines.map(({ value: m }) => [m.name, m.amount ?? '-', m.when ?? '-', m.note ?? '-']);
    out.push({
      title: t('wellbeing.summary.medicines'),
      ...(rows.length ? { rows: [[t('wellbeing.medicines.name'), t('wellbeing.medicines.amount'), t('wellbeing.medicines.when'), t('wellbeing.note')], ...rows] } : { lines: [t('wellbeing.summary.nothing')] }),
    });
  }
  if (choice.appointments) {
    const rows = [...data.appointments].sort((a, b) => a.value.day.localeCompare(b.value.day)).map(({ value: a }) => [`${short(a.day)}${a.time ? `, ${a.time}` : ''}`, a.who, a.where ?? '-', a.note ?? '-']);
    out.push({
      title: t('wellbeing.appointments'),
      ...(rows.length ? { rows: [[t('wellbeing.day'), t('wellbeing.appointments.who'), t('wellbeing.appointments.where'), t('wellbeing.note')], ...rows] } : { lines: [t('wellbeing.summary.nothing')] }),
    });
  }
  return out;
}

export const asText = (heading: string[], sections: Section[]): string =>
  [...heading, ...sections.flatMap((s) => ['', s.title, ...(s.rows ?? []).map((r) => r.join(' | ')), ...(s.lines ?? [])])].join('\n');

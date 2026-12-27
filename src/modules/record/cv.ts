/** A CV from what the member chose to put in. Health, safety and learning levels can never be part of it. */
import type { RecordFact } from '@/core';
import type { About, Entry, EntryKind } from './store';

export interface Proof { title: string; org: string; hours: number; skills: string[]; day: string; link: string }
export interface Cv { name: string; about: About; entries: Entry[]; learned: { title: string; at?: string }[]; proofs: Proof[] }
export const SECTIONS: readonly EntryKind[] = ['job', 'study', 'certificate', 'skill', 'language'];

export const proofsOf = (facts: RecordFact[]): Proof[] =>
  facts.flatMap((f) => (f.proof ? [{ title: f.title, org: f.proof.by, hours: f.proof.hours ?? 0, skills: f.proof.skills ?? [], day: f.at ?? '', link: f.proof.link }] : []));
export const years = (e: Entry): string => [e.from, e.to].filter(Boolean).join(' – ');

/** JSON Resume, an open format that other CV programs can read (jsonresume.org). */
export function asJsonResume(cv: Cv): unknown {
  const of = (k: EntryKind) => cv.entries.filter((e) => e.kind === k);
  const email = /\S+@\S+\.\S+/.exec(cv.about.contact ?? '')?.[0];
  return {
    basics: { name: cv.name, label: cv.about.headline, summary: cv.about.about, ...(email && { email }) },
    work: of('job').map((e) => ({ name: e.org, position: e.title, startDate: e.from, endDate: e.to, summary: e.details })),
    volunteer: cv.proofs.map((p) => ({ organization: p.org, position: p.title, startDate: p.day, endDate: p.day, summary: `${p.hours} h`, url: p.link })),
    education: of('study').map((e) => ({ institution: e.org, area: e.title, startDate: e.from, endDate: e.to })),
    certificates: [...of('certificate').map((e) => ({ name: e.title, issuer: e.org, date: e.to ?? e.from })), ...cv.learned.map((l) => ({ name: l.title, date: l.at?.slice(0, 10) }))],
    skills: [...new Set([...of('skill').map((e) => e.title), ...cv.proofs.flatMap((p) => p.skills)])].map((name) => ({ name })),
    languages: of('language').map((e) => ({ language: e.title, fluency: e.details })),
  };
}

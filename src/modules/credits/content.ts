import decisionsData from './content/decisions.json';
import groupsData from './content/groups.json';
import papersData from './content/papers.json';

export interface Paper { id: string; title: string; group: string; version: string; summary: string; audience: string; plan: string; file: string; words: number }
export interface Group { id: string; name: string; remit: string; bodies: { name: string; source: string }[]; members: { id: string; name: string; role: string; viewpoint: string; watches_for: string }[] }
export type DecisionStatus = 'settled' | 'owner' | 'expert' | 'law';
export interface Decision {
  id: string; group: string; question: string; options: string[]; decided: string; why: string; status: DecisionStatus;
  /** None for the author's own decisions. */
  votes?: { for: number; against: number; abstain: number }; dissent: { member: string; text: string }[];
}
export const papers = papersData as Paper[];
export const groups = groupsData as Group[];
export const decisions = decisionsData as unknown as Decision[];

const texts = import.meta.glob<{ default: { text: string } }>('./content/papers/*.json');
const minutes = import.meta.glob<{ default: { text: string } }>('./content/minutes/*.json');
const load = async (from: typeof texts, path: string) => (await from[path]?.())?.default.text;
export const paperText = (id: string) => load(texts, `./content/papers/${id}.json`);
export const minutesText = (id: string) => load(minutes, `./content/minutes/${id}.json`);

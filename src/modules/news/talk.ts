/** Comments and debates. Kept on this device until LifeLink's own server can carry them to other members. */
import { getStore } from '@/core';

export const SIDES = ['for', 'against', 'unsure'] as const;
export type Side = (typeof SIDES)[number];
export interface Post {
  story: string;
  /** Present in a debate. Missing for an ordinary comment. */
  side?: Side;
  text: string;
  /** Where the writer got it from. */
  source?: string;
  /** Answering another post in a debate: what the writer understood it to say, in their own words. */
  heard?: string;
  replyTo?: string;
  at: string;
  /** Only on made-up examples. */
  demoName?: string;
  /** This member marked it as having changed their thinking. */
  moved?: true;
  hidden?: true;
}
export const LENGTH = { text: 1200, heard: 300, source: 300, question: 160 };
export const posts = getStore<Post>('news', 'posts');
export const questions = getStore<string>('news', 'questions');
/** "adult": the member said that they are 16 or over. */
export const prefs = getStore<boolean>('news', 'prefs');

export type Problem = 'empty' | 'heard' | 'source';
export function problemWith(post: Pick<Post, 'text' | 'side' | 'replyTo' | 'heard' | 'source'>): Problem | undefined {
  if (!post.text.trim()) return 'empty';
  if (post.side && post.replyTo && !post.heard?.trim()) return 'heard';
  if (post.source?.trim() && !/^https:\/\/[^\s/]+\.[^\s]+$/.test(post.source.trim())) return 'source';
  return undefined;
}
export async function addPost(post: Omit<Post, 'at'>): Promise<void> {
  const at = new Date().toISOString();
  const trimmed = (s?: string) => s?.trim() || undefined;
  await posts.put(`${at}-${crypto.randomUUID().slice(0, 8)}`, { ...post, text: post.text.trim(), heard: trimmed(post.heard), source: trimmed(post.source), at });
}
/** Removes a post and the answers under it. */
export async function removePost(key: string): Promise<void> {
  for (const e of await posts.list()) if (e.key === key || e.value.replyTo === key) await posts.delete(e.key);
}
export interface Entry { key: string; value: Post }
/** One from each side in turn, oldest first, so that the louder side does not fill the page. */
export function takeTurns(entries: Entry[]): Entry[] {
  const tops = entries.filter((e) => !e.value.replyTo);
  const lanes = SIDES.map((side) => tops.filter((e) => e.value.side === side));
  const out: Entry[] = [];
  for (let i = 0; i < Math.max(0, ...lanes.map((l) => l.length)); i++) for (const lane of lanes) if (lane[i]) out.push(lane[i]!);
  return out;
}
export async function addExamples(t: (key: string) => string): Promise<void> {
  const base = Date.UTC(2026, 11, 26, 9);
  const examples: [string, Partial<Post>][] = [
    ['1', { side: 'for' }], ['2', { side: 'for' }], ['3', { side: 'against' }], ['4', { side: 'unsure' }],
    ['5', { side: 'against', replyTo: 'example-1', heard: t('news.example.5.heard') }], ['6', {}], ['7', {}],
  ];
  await questions.put('practice', t('news.example.question'));
  for (const [n, part] of examples)
    await posts.put(`example-${n}`, { story: 'practice', text: t(`news.example.${n}`), demoName: t(`news.example.${n}.name`), at: new Date(base + Number(n) * 60_000).toISOString(), ...part });
}

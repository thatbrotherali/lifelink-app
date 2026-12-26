/** What the member makes. Encrypted in the private space, and only ever on this device. */
import { getStore } from '@/core';
import type { Drawing } from './drawing';

export type WorkKind = 'text' | 'drawing' | 'sound';
export interface Work {
  kind: WorkKind;
  title: string;
  createdAt: string;
  updatedAt: string;
  text?: string;
  /** A small picture of a drawing, for the list. */
  preview?: string;
  seconds?: number;
}
/** Kept apart from the list, because the list is opened and decrypted as a whole. */
export type Media = { drawing: Drawing } | { sound: Blob };

export const works = getStore<Work>('create', 'works');
export const media = getStore<Media>('create', 'media');

/** Media first: a work in the list then always has its contents. */
export async function saveWork(id: string, patch: Pick<Work, 'kind' | 'title'> & Partial<Work>, contents?: Media): Promise<void> {
  const now = new Date().toISOString();
  if (contents) await media.put(id, contents);
  const old = await works.get(id);
  await works.put(id, { createdAt: now, ...old, ...patch, updatedAt: now });
}
export async function removeWork(id: string): Promise<void> {
  await works.delete(id);
  await media.delete(id);
}

const ENDINGS: Record<string, string> = { 'text/plain': 'txt', 'image/png': 'png', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' };
/** An ordinary file with a name that every system accepts. */
export function fileOf(title: string, fallback: string, contents: Blob): File {
  const type = contents.type.split(';')[0]!;
  // Dots at either end are trouble on some systems, and slashes on all.
  const name = title.replace(/[\p{Cc}\p{Cf}<>:"/\\|?*]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80).replace(/^[. ]+|[. ]+$/g, '') || fallback;
  return new File([contents], `${name}.${ENDINGS[type] ?? 'bin'}`, { type });
}

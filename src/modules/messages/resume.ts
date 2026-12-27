import { t, type Resume } from '@/core';
import { summary } from './connection';

/** Only when something is waiting. Before messaging runs there is nothing true to say. */
export async function resume(): Promise<Resume[]> {
  const now = summary.get();
  if (!now) return [];
  return ([['requests', now.requests], ['unread', now.unread]] as const).flatMap(([what, count]): Resume[] =>
    count > 0 ? [{ title: t(`messages.home.${what}`, { count }), detail: t('messages.home.open'), to: '/messages', why: 'waiting' }] : []);
}

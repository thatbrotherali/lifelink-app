import { t, type Resume } from '@/core';
import { lists } from './lists';
import { kept } from './places';

/** Only that something is kept, not what: others may see Home, and a refuge's name or what happened to someone could put them at risk. */
export async function resume(): Promise<Resume[]> {
  const [count, mine] = await Promise.all([kept.count(), lists.count()]);
  return [
    ...(mine ? [{ title: t('services.list'), to: '/services/events', why: 'unfinished' as const }] : []),
    ...(count ? [{ title: t('services.kept'), detail: t('services.kept.count', { count }), to: '/services', why: 'recent' as const }] : []),
  ];
}

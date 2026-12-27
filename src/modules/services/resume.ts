import { t, type Resume } from '@/core';
import { kept } from './places';

/** Only that something is kept, not what: others may see Home, and a refuge's name could put someone at risk. */
export async function resume(): Promise<Resume[]> {
  const count = await kept.count();
  return count ? [{ title: t('services.kept'), detail: t('services.kept.count', { count }), to: '/services', why: 'recent' }] : [];
}

import { Signpost } from 'lucide-react';
import { useT } from '@/core';
import { ListRow } from '@/ui';
import { unfinished } from '../state';
import { useStart } from './hooks';

/** On Home, where others may look: only that there is something to continue. Never a level or a subject. */
export function StartRow() {
  const t = useT();
  const { state } = useStart();
  if (!state || !unfinished(state)) return null;
  return <ListRow icon={Signpost} tint="learn" title={t('learn.place.name')} detail={t('learn.place.continue')} to="/learn/start" />;
}

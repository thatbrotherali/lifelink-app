import { Landmark } from 'lucide-react';
import { useStore, useT } from '@/core';
import { ListRow } from '@/ui';
import { kept } from '../places';

/** Only that something is kept, not what: others may see Home, and a refuge's name could put someone at risk. */
export default function HomeRow() {
  const t = useT();
  const { entries } = useStore(kept);
  if (!entries.length) return null;
  return <ListRow icon={Landmark} tint="people" title={t('services.kept')} detail={t('services.kept.count', { count: entries.length })} to="/services" />;
}

import { Hammer } from 'lucide-react';
import { useStore, useT } from '@/core';
import { ListRow } from '@/ui';
import { mine, works } from '../store';
import { dayText } from './WorkRow';

/** The next work the member put themselves down for. */
export default function HomeRow() {
  const t = useT();
  const known = useStore(works).entries;
  const next = useStore(mine).entries.filter((e) => e.value.state === 'taken').flatMap((e) => known.find((k) => k.key === e.key)?.value.work ?? [])
    .sort((a, b) => (a.day ?? '9999').localeCompare(b.day ?? '9999'))[0];
  if (!next) return null;
  return <ListRow icon={Hammer} tint="learn" title={next.title} detail={next.day ? dayText(next.day) : t('works.mine.taken')} to={`/works/item/${next.id}`} />;
}

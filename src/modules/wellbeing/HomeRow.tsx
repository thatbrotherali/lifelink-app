import { Smile } from 'lucide-react';
import { useT } from '@/core';
import { ListRow } from '@/ui';

/** The same for everyone, always: it never says whether the member wrote something, and never reminds. */
export default function HomeRow() {
  const t = useT();
  return <ListRow icon={Smile} tint="health" title={t('wellbeing.ask')} detail={t('wellbeing.ask.detail')} to="/wellbeing" />;
}

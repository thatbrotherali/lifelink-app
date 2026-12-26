import { MessagesSquare } from 'lucide-react';
import { useT } from '@/core';
import { ListRow } from '@/ui';
import { summary } from './connection';
import { useValue } from './lib/observable';

/** Only when something is waiting. Before messaging runs there is nothing true to say. */
export default function HomeRow() {
  const t = useT();
  const now = useValue(summary);
  if (!now) return null;
  return (
    <>
      {now.requests > 0 && <ListRow icon={MessagesSquare} tint="people" title={t('messages.home.requests', { count: now.requests })} detail={t('messages.home.open')} to="/messages" />}
      {now.unread > 0 && <ListRow icon={MessagesSquare} tint="people" title={t('messages.home.unread', { count: now.unread })} detail={t('messages.home.open')} to="/messages" />}
    </>
  );
}

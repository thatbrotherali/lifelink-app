import { formatDate, useStore } from '@/core';
import { CalendarHeart } from 'lucide-react';
import { ListRow } from '@/ui';
import { items } from '../items';
import { momentOf } from '../time';
import '../community.css';

const WEEK = 7 * 24 * 3_600_000;

/** The next event the member keeps, if it is within a week. */
export default function HomeRow() {
  const now = Date.now();
  const next = useStore(items).entries
    .flatMap(({ key, value }) => (value.content.kind === 'event' && !value.demo ? [{ key, value, title: value.content.title, at: momentOf(value.content.start, value.content.zone).getTime() }] : []))
    .filter((e) => e.at > now && e.at < now + WEEK)
    .sort((a, b) => a.at - b.at)[0];
  if (!next) return null;
  return (
    <ListRow
      icon={CalendarHeart} tint="people" title={next.title} to={`/community/item/${next.key}`}
      detail={formatDate(new Date(next.at), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
    />
  );
}

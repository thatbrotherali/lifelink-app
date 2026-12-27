import { Hammer } from 'lucide-react';
import { formatDate, useT } from '@/core';
import { DemoTag, ListRow } from '@/ui';
import type { Work } from '../types';

export const dayText = (day: string) => formatDate(`${day}T12:00:00`, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export function WorkRow({ work: w, note, demo }: { work: Work; note?: string; demo?: boolean }) {
  const t = useT();
  const facts = [w.place, w.day && dayText(w.day), t('works.hours', { count: w.hours }), t(`works.terms.${w.terms}`)].filter(Boolean).join(', ');
  return <ListRow icon={Hammer} tint="learn-soft" title={w.title} detail={note ? <>{facts}<br /><strong>{note}</strong></> : facts} end={demo && <DemoTag />} to={`/works/item/${w.id}`} />;
}

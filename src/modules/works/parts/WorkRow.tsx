import { Hammer } from 'lucide-react';
import { formatDate, useT, type Translate } from '@/core';
import { ListRow } from '@/ui';
import type { Work } from '../types';

export const dayText = (day: string) => formatDate(`${day}T12:00:00`, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
/** Where, when, how long, and whether it is paid: what decides if someone reads on. */
export const inShort = (t: Translate, w: Work): string => [w.place, w.day && dayText(w.day), t('works.hours', { count: w.hours }), t(`works.terms.${w.terms}`)].filter(Boolean).join(', ');

export function WorkRow({ work: w, note }: { work: Work; note?: string }) {
  const t = useT();
  const facts = inShort(t, w);
  return <ListRow icon={Hammer} tint="works-soft" title={w.title} detail={note ? <>{facts}<br /><strong>{note}</strong></> : facts} to={`/works/item/${w.id}`} />;
}

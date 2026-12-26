import { CalendarDays, FileQuestion, HandHeart, MessageCircleQuestion, Vote } from 'lucide-react';
import { useT, type Translate } from '@/core';
import { DemoTag, EmptyState, ListRow, PageHeader, Tag, type IconType } from '@/ui';
import type { Item, Kind } from '../items';
import { eventTime } from '../words';

export const ICONS: Record<Kind, IconType> = { event: CalendarDays, offer: HandHeart, proposal: MessageCircleQuestion, poll: Vote };

/** Who it is from. Always next to the title of anything that this member did not make. */
export function Origin({ item }: { item: Item }) {
  const t = useT();
  if (item.demo) return <DemoTag />;
  if (item.from === undefined) return null;
  return <Tag>{item.from ? t('community.from', { name: item.from }) : t('community.fromUnknown')}</Tag>;
}

function detailOf(t: Translate, { content: c }: Item): string {
  switch (c.kind) {
    case 'event': return [eventTime(t, c), c.place].filter(Boolean).join(', ');
    case 'offer': return [t(`community.offer.${c.direction}`), c.when, c.place].filter(Boolean).join(', ');
    case 'proposal': return t('community.proposal.points', { pros: c.pros.length, cons: c.cons.length, questions: c.questions.length });
    case 'poll': return t('community.poll.options', { count: c.options.length });
  }
}
export function ItemRow({ id, item }: { id: string; item: Item }) {
  const t = useT();
  const marked = item.demo || item.from !== undefined;
  return (
    <ListRow
      icon={ICONS[item.content.kind]} title={item.content.title} to={`/community/item/${id}`}
      detail={<>{detailOf(t, item)}{marked && <span className="community-origin"><Origin item={item} /></span>}</>}
    />
  );
}

export function NotHere() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('community.name')} back={{ to: '/community', label: t('community.name') }} />
      <EmptyState icon={FileQuestion} title={t('community.notHere')}><p>{t('community.notHereDetail')}</p></EmptyState>
    </>
  );
}

import { formatDate, useStore, useT } from '@/core';
import { ButtonLink, Card } from '@/ui';
import { items } from '../items';
import { momentOf } from '../time';
import { Origin } from './common';
import '../community.css';

const WEEK = 7 * 24 * 3_600_000;

/** The next event the member keeps, if it is within a week. */
export default function HomeCard() {
  const t = useT();
  const now = Date.now();
  const next = useStore(items).entries
    .flatMap(({ key, value }) => (value.content.kind === 'event' && !value.demo ? [{ key, value, title: value.content.title, at: momentOf(value.content.start, value.content.zone).getTime() }] : []))
    .filter((e) => e.at > now && e.at < now + WEEK)
    .sort((a, b) => a.at - b.at)[0];
  if (!next) return null;
  return (
    <Card title={t('community.home.title')}>
      <div className="ll-stack-s">
        <strong>{next.title}</strong>
        <span className="ll-muted">{formatDate(new Date(next.at), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span>
        <span><Origin item={next.value} /></span>
        <div><ButtonLink to={`/community/item/${next.key}`}>{t('community.home.open')}</ButtonLink></div>
      </div>
    </Card>
  );
}
